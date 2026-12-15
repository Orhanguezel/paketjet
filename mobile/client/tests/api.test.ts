import { describe, expect, test } from 'bun:test';
import { createPaketjetApi } from '../src/api';

describe('PaketJet API origin', () => {
  test('requires a secure origin', () => {
    expect(() => createPaketjetApi(undefined)).toThrow();
    expect(() => createPaketjetApi('http://paketjet.com')).toThrow();
    expect(() => createPaketjetApi('https://paketjet.com/api')).toThrow();
    expect(() => createPaketjetApi('https://paketjet.com')).not.toThrow();
  });
});

test('listing search uses the web API filter contract', async () => {
  const previous = globalThis.fetch;
  let requested = '';
  globalThis.fetch = (async (url: string | URL | Request) => {
    requested = String(url);
    return new Response(JSON.stringify({ data: [], total: 0, page: 2, limit: 20 }), { status: 200 });
  }) as unknown as typeof fetch;
  try {
    const result = await createPaketjetApi('https://paketjet.com').listings({ from_city: 'İstanbul', to_city: 'Ankara', page: 2 });
    expect(requested).toContain('/api/ilanlar?');
    expect(new URL(requested).searchParams.get('from_city')).toBe('İstanbul');
    expect(new URL(requested).searchParams.get('to_city')).toBe('Ankara');
    expect(result.page).toBe(2);
  } finally { globalThis.fetch = previous; }
});

test('customer signup omits carrier-only role while carrier signup includes it', async () => {
  const previous = globalThis.fetch;
  const bodies: Record<string, unknown>[] = [];
  globalThis.fetch = (async (_url: string | URL | Request, init?: RequestInit) => {
    bodies.push(JSON.parse(String(init?.body)));
    return new Response(JSON.stringify({ user: { id: '1', email: 'a@example.test' }, access_token: 'a', refresh_token: 'r', token_type: 'bearer' }), { status: 200 });
  }) as unknown as typeof fetch;
  try {
    const api = createPaketjetApi('https://paketjet.com');
    await api.signup({ email: 'a@example.test', password: 'Test1234!', full_name: 'Ada Yol', role: 'customer' });
    await api.signup({ email: 'b@example.test', password: 'Test1234!', full_name: 'Bora Yol', role: 'carrier' });
    expect(bodies[0]).not.toHaveProperty('options');
    expect(bodies[1]).toMatchObject({ options: { data: { role: 'carrier' } } });
  } finally { globalThis.fetch = previous; }
});

test('expired bearer session clears native state via callback', async () => {
  const previous = globalThis.fetch;
  let cleared = 0;
  globalThis.fetch = (async () => new Response(JSON.stringify({ error: { message: 'unauthorized' } }), { status: 401 })) as unknown as typeof fetch;
  try {
    await expect(createPaketjetApi('https://paketjet.com', () => 'expired', async () => { cleared++; return false; }).me()).rejects.toThrow('unauthorized');
    expect(cleared).toBe(1);
  } finally { globalThis.fetch = previous; }
});

test('an expired bearer request refreshes once and retries with the new token', async () => {
  const previous = globalThis.fetch;
  let current = 'expired', calls = 0, renewals = 0;
  globalThis.fetch = (async (_url: string | URL | Request, init?: RequestInit) => {
    calls++;
    const bearer = new Headers(init?.headers).get('authorization');
    return bearer === 'Bearer fresh'
      ? new Response(JSON.stringify({ user: { id: 'one', email: 'one@example.test' } }), { status: 200 })
      : new Response(JSON.stringify({ error: { message: 'expired' } }), { status: 401 });
  }) as unknown as typeof fetch;
  try {
    const api = createPaketjetApi('https://paketjet.com', () => current, async () => { renewals++; current = 'fresh'; return true; });
    expect((await api.me()).user.id).toBe('one');
    expect(renewals).toBe(1);
    expect(calls).toBe(2);
  } finally { globalThis.fetch = previous; }
});
