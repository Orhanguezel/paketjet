import { afterAll, describe, expect, it } from 'bun:test';
import { authHeaders, closeTestApp, getTestApp, loginUser, randomEmail, registerAdminUser, registerUser } from './setup';

afterAll(closeTestApp);

describe('POST /api/admin/users', () => {
  const url = '/api/admin/users';
  const password = 'Test-fixture-only-8h!2z';
  const payload = { email: randomEmail(), password, full_name: 'Yönetici Test' };

  it('requires an authenticated administrator', async () => {
    const app = await getTestApp();
    expect((await app.inject({ method: 'POST', url, payload })).statusCode).toBe(401);

    const customer = await registerUser(app, { email: randomEmail(), password });
    const response = await app.inject({
      method: 'POST', url, payload, headers: authHeaders(customer.token!),
    });
    expect(response.statusCode).toBe(403);
  });

  it('creates a working administrator and rejects weak or duplicate submissions', async () => {
    const app = await getTestApp();
    const admin = await registerAdminUser(app);
    const headers = authHeaders(admin.token!);

    const weak = await app.inject({
      method: 'POST', url, headers, payload: { ...payload, password: 'admin123' },
    });
    expect(weak.statusCode).toBe(400);

    const responses = await Promise.all([
      app.inject({ method: 'POST', url, headers, payload }),
      app.inject({ method: 'POST', url, headers, payload: { ...payload, email: payload.email.toUpperCase() } }),
    ]);
    expect(responses.map((response) => response.statusCode).sort()).toEqual([201, 409]);
    const created = responses.find((response) => response.statusCode === 201)!.json();
    expect(Object.keys(created)).toEqual(['id']);

    const login = await loginUser(app, payload.email, password);
    expect(login.status).toBe(200);
    expect(login.body.user).toMatchObject({ id: created.id, role: 'admin', email: payload.email });

    const users = await app.inject({
      method: 'GET', url: `${url}?role=admin&q=${encodeURIComponent(payload.email)}`,
      headers: authHeaders(login.token!),
    });
    expect(users.statusCode).toBe(200);
    expect(users.json()).toMatchObject([{ id: created.id, role: 'admin', full_name: payload.full_name }]);
  });
});
