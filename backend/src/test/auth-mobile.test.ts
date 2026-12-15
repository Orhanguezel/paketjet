import { afterAll, expect, it } from 'bun:test';
import { randomUUID } from 'node:crypto';
import { closeTestApp, getTestApp, registerUser } from './setup';

afterAll(closeTestApp);

it('mobile signup returns a secure refresh pair while web signup remains cookie-only', async () => {
  const app = await getTestApp();
  const payload = (email: string) => ({ email, password: randomUUID(), full_name: 'Mobil Test', rules_accepted: true, kvkk_explicit_consent: true, options: { data: { role: 'carrier' } } });
  const mobile = await app.inject({ method: 'POST', url: '/api/auth/mobile/signup', payload: payload(`mobile-${randomUUID()}@example.test`) });
  expect(mobile.statusCode).toBe(200);
  expect(mobile.headers['cache-control']).toBe('no-store');
  expect(mobile.json().refresh_token).toMatch(/^[0-9a-f-]{36}\.[0-9a-f-]{36}$/);
  expect(mobile.json().user.role).toBe('carrier');
  const customer = await app.inject({ method: 'POST', url: '/api/auth/mobile/signup', payload: { email: `sender-${randomUUID()}@example.test`, password: randomUUID(), full_name: 'Gönderici Test', rules_accepted: true, kvkk_explicit_consent: true } });
  expect(customer.statusCode).toBe(200);
  expect(customer.json().user.role).toBe('customer');
  const web = await app.inject({ method: 'POST', url: '/api/auth/signup', payload: payload(`web-${randomUUID()}@example.test`) });
  expect(web.statusCode).toBe(200);
  expect(web.json()).not.toHaveProperty('refresh_token');
});

it('mobile login rotates a single-use refresh token and logout revokes it', async () => {
  const app = await getTestApp();
  const email = `mobile-${randomUUID()}@example.test`, password = randomUUID();
  await registerUser(app, { email, password });
  const login = await app.inject({ method: 'POST', url: '/api/auth/mobile/login', payload: { email, password } });
  expect(login.statusCode).toBe(200);
  const first = login.json() as { access_token: string; refresh_token: string };
  expect(first.access_token.length).toBeGreaterThan(20);
  expect(first.refresh_token).toMatch(/^[0-9a-f-]{36}\.[0-9a-f-]{36}$/);
  const refreshed = await app.inject({ method: 'POST', url: '/api/auth/mobile/refresh', payload: { refresh_token: first.refresh_token } });
  expect(refreshed.statusCode).toBe(200);
  const second = refreshed.json() as { access_token: string; refresh_token: string };
  expect(second.refresh_token).not.toBe(first.refresh_token);
  expect((await app.inject({ method: 'POST', url: '/api/auth/mobile/refresh', payload: { refresh_token: first.refresh_token } })).statusCode).toBe(401);
  expect((await app.inject({ method: 'GET', url: '/api/auth/user', headers: { authorization: `Bearer ${second.access_token}` } })).statusCode).toBe(200);
  expect((await app.inject({ method: 'POST', url: '/api/auth/mobile/logout', payload: { refresh_token: second.refresh_token } })).statusCode).toBe(204);
  expect((await app.inject({ method: 'POST', url: '/api/auth/mobile/refresh', payload: { refresh_token: second.refresh_token } })).statusCode).toBe(401);
});

it('mobile concurrent refresh allows only one winner; web response stays cookie-only', async () => {
  const app = await getTestApp();
  const email = `mobile-${randomUUID()}@example.test`, password = randomUUID();
  await registerUser(app, { email, password });
  const web = await app.inject({ method: 'POST', url: '/api/auth/token', payload: { email, password } });
  expect(web.statusCode).toBe(200);
  expect(web.json()).not.toHaveProperty('refresh_token');
  const login = await app.inject({ method: 'POST', url: '/api/auth/mobile/login', payload: { email, password } });
  const raw = (login.json() as { refresh_token: string }).refresh_token;
  const request = () => app.inject({ method: 'POST', url: '/api/auth/mobile/refresh', payload: { refresh_token: raw } });
  const results = await Promise.all([request(), request()]);
  expect(results.map(x => x.statusCode).sort()).toEqual([200, 401]);
});
