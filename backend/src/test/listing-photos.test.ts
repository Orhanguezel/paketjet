import { afterAll, expect, test } from 'bun:test';
import { randomUUID } from 'node:crypto';
import { eq } from 'drizzle-orm';
import { db } from '@/db/client';
import { ilanlar } from '@/modules/ilanlar/schema';
import { closeTestApp, getTestApp, registerUser, authHeaders } from './setup';

afterAll(closeTestApp);

test('only listing owner can upload, list and remove bounded photos', async () => {
  const app = await getTestApp();
  const owner = await registerUser(app, { email: `photo-${randomUUID()}@example.test`, password: 'Test1234!', role: 'carrier' });
  const stranger = await registerUser(app, { email: `photo-${randomUUID()}@example.test`, password: 'Test1234!', role: 'carrier' });
  const created = await app.inject({ method: 'POST', url: '/api/ilanlar', headers: authHeaders(owner.token!), payload: {
    from_city: 'İstanbul', to_city: 'Ankara', departure_date: new Date(Date.now() + 86400000).toISOString(), vehicle_type: 'van', contact_phone: '05551234567',
  } });
  expect(created.statusCode).toBe(201);
  const id = created.json().id as string;
  await db.update(ilanlar).set({ status: 'active' }).where(eq(ilanlar.id, id));
  const page = await app.inject({ method: 'GET', url: '/api/ilanlar/my-page?page=1&limit=1', headers: authHeaders(owner.token!) });
  expect(page.statusCode).toBe(200);
  expect(page.json().data).toHaveLength(1);
  expect((await app.inject({ method: 'GET', url: `/api/ilanlar/${id}/owner`, headers: authHeaders(stranger.token!) })).statusCode).toBe(404);
  expect((await app.inject({ method: 'GET', url: `/api/ilanlar/${id}/owner`, headers: authHeaders(owner.token!) })).statusCode).toBe(200);
  const boundary = 'test-photo-boundary';
  const png = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+/5e8AAAAASUVORK5CYII=', 'base64');
  const body = Buffer.concat([Buffer.from(`--${boundary}\r\nContent-Disposition: form-data; name="file"; filename="one.png"\r\nContent-Type: image/png\r\n\r\n`), png, Buffer.from(`\r\n--${boundary}--\r\n`)]);
  const headers = { ...authHeaders(owner.token!), 'content-type': `multipart/form-data; boundary=${boundary}` };
  const denied = await app.inject({ method: 'POST', url: `/api/ilanlar/${id}/photos`, headers: { ...headers, ...authHeaders(stranger.token!) }, payload: body });
  expect(denied.statusCode).toBe(404);
  const uploaded = await app.inject({ method: 'POST', url: `/api/ilanlar/${id}/photos`, headers, payload: body });
  expect(uploaded.statusCode).toBe(201);
  const ownerAfterPhoto = await app.inject({ method: 'GET', url: `/api/ilanlar/${id}/owner`, headers: authHeaders(owner.token!) });
  expect(ownerAfterPhoto.json().status).toBe('pending_approval');
  expect((await app.inject({ method: 'GET', url: `/api/ilanlar/${id}` })).statusCode).toBe(404);
  const photo = uploaded.json() as { id: string; url: string };
  expect(photo.url).toContain('/ilanlar/');
  const second = await app.inject({ method: 'POST', url: `/api/ilanlar/${id}/photos`, headers, payload: body });
  expect(second.statusCode).toBe(201);
  const secondId = second.json().id as string;
  expect((await app.inject({ method: 'PATCH', url: `/api/ilanlar/${id}/photos/order`, headers: authHeaders(stranger.token!), payload: { ids: [secondId, photo.id] } })).statusCode).toBe(409);
  expect((await app.inject({ method: 'PATCH', url: `/api/ilanlar/${id}/photos/order`, headers: authHeaders(owner.token!), payload: { ids: [secondId, photo.id] } })).statusCode).toBe(200);
  expect((await app.inject({ method: 'GET', url: `/api/ilanlar/${id}/photos`, headers: authHeaders(stranger.token!) })).statusCode).toBe(404);
  const listed = await app.inject({ method: 'GET', url: `/api/ilanlar/${id}/photos`, headers: authHeaders(owner.token!) });
  expect(listed.json().data.map((item: { id: string }) => item.id)).toEqual([secondId, photo.id]);
  expect((await app.inject({ method: 'DELETE', url: `/api/ilanlar/${id}/photos/${photo.id}`, headers: authHeaders(stranger.token!) })).statusCode).toBe(404);
  expect((await app.inject({ method: 'DELETE', url: `/api/ilanlar/${id}/photos/${photo.id}`, headers: authHeaders(owner.token!) })).statusCode).toBe(200);
  expect((await app.inject({ method: 'GET', url: `/api/ilanlar/${id}/photos`, headers: authHeaders(owner.token!) })).json().data).toHaveLength(1);
}, 30000);
