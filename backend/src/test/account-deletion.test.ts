import { afterAll, beforeAll, expect, it } from 'bun:test';
import { randomUUID } from 'node:crypto';
import type { FastifyInstance } from 'fastify';
import { eq } from 'drizzle-orm';
import { createApp } from '@/app';
import { db } from '@/db/client';
import { requireAuth } from '@/common/middleware/auth';
import { requireAdmin } from '@/common/middleware/roles';
import { users } from '@/modules/auth/schema';
import { ilanlar, ilanPhotos } from '@/modules/ilanlar/schema';
import { storageAssets } from '@/modules/storage/schema';
import { userCredits } from '@/modules/purchases/schema';
import { paymentSessions } from '@/modules/purchases/session.schema';
import { registerAccountDeletion, registerAccountDeletionAdmin } from '@/modules/accountDeletion';
import { authHeaders, loginUser, randomEmail, registerAdminUser, registerUser } from './setup';
import { listing } from './purchase-fixtures';

let app: FastifyInstance;
beforeAll(async () => {
  if (process.env.NODE_ENV !== 'test' || !process.env.DB_NAME?.startsWith('paketjet_test_')) throw new Error('isolated_test_db_required');
  app = await createApp() as unknown as FastifyInstance;
  // routes.ts kaydi yapilana kadar modulu ayni prefix ve guard'larla burada baglar; yapildiysa tekrar baglamaz.
  if (!app.hasRoute({ method: 'GET', url: '/api/account/deletion-request' })) {
    await app.register(async (api) => {
      await api.register(async (adminApi) => {
        adminApi.addHook('onRequest', requireAuth);
        adminApi.addHook('onRequest', requireAdmin);
        await adminApi.register(registerAccountDeletionAdmin);
      }, { prefix: '/admin' });
      await registerAccountDeletion(api);
    }, { prefix: '/api' });
  }
  await app.ready();
});
afterAll(async () => { await app?.close(); });

const URL = '/api/account/deletion-request';

it('user requests, cancels and re-requests deletion with e-mail confirmation', async () => {
  const email = randomEmail(), password = randomUUID();
  const { token } = await registerUser(app, { email, password });
  const h = authHeaders(token!);
  expect((await app.inject({ method: 'POST', url: URL })).statusCode).toBe(401);
  expect((await app.inject({ method: 'GET', url: URL, headers: h })).json().request).toBeNull();
  expect((await app.inject({ method: 'POST', url: URL, headers: h, payload: { confirm_email: 'other@example.test' } })).statusCode).toBe(400);
  const created = await app.inject({ method: 'POST', url: URL, headers: h, payload: { confirm_email: email.toUpperCase(), source: 'mobile' } });
  expect(created.statusCode).toBe(201);
  expect(created.json().request.status).toBe('pending');
  expect(new Date(created.json().request.due_at).getTime()).toBeGreaterThan(Date.now() + 29 * 86_400_000);
  expect((await app.inject({ method: 'POST', url: URL, headers: h, payload: { confirm_email: email } })).statusCode).toBe(409);
  const cancelled = await app.inject({ method: 'DELETE', url: URL, headers: h });
  expect(cancelled.json().request.status).toBe('cancelled');
  expect((await app.inject({ method: 'DELETE', url: URL, headers: h })).statusCode).toBe(404);
  expect((await app.inject({ method: 'POST', url: URL, headers: h, payload: { confirm_email: email } })).statusCode).toBe(201);
}, 30000);

it('admin fulfillment is blocked by open payments and balances, then anonymizes while retaining financial rows', async () => {
  const email = randomEmail(), password = randomUUID();
  const signup = await registerUser(app, { email, password, role: 'carrier' });
  const userId = signup.body.user.id as string;
  const h = authHeaders(signup.token!);
  const listingId = await listing(userId);
  const openRef = `test-open-${randomUUID()}`, doneRef = `test-done-${randomUUID()}`;
  await db.insert(paymentSessions).values([
    { payment_ref: openRef, user_id: userId, kind: 'credits', provider: 'test', amount: '50.00', state: 'pending', expires_at: new Date(Date.now() + 3600_000) },
    { payment_ref: doneRef, user_id: userId, kind: 'credits', provider: 'test', amount: '50.00', state: 'completed', expires_at: new Date() },
  ]);
  await db.insert(userCredits).values({ id: randomUUID(), user_id: userId, balance: 2 });
  await db.insert(ilanPhotos).values({ id: randomUUID(), ilan_id: listingId, url: `/uploads/ilanlar/${listingId}/${randomUUID()}.jpg`, order: 0 });
  const asset = (folder: string) => ({ id: randomUUID(), user_id: userId, name: 'a.jpg', bucket: 'test', path: `${folder}/${randomUUID()}.jpg`, folder, mime: 'image/jpeg', size: 1, provider: 'local' });
  const avatar = asset(`avatars/${userId}`), siteAsset = asset('site');
  await db.insert(storageAssets).values([avatar, siteAsset]);
  const requestId = (await app.inject({ method: 'POST', url: URL, headers: h, payload: { confirm_email: email } })).json().request.id as string;

  const admin = await registerAdminUser(app);
  const ah = authHeaders(admin.token!);
  expect((await app.inject({ method: 'GET', url: '/api/admin/account-deletions', headers: h })).statusCode).toBe(403);
  const list = await app.inject({ method: 'GET', url: '/api/admin/account-deletions?status=pending', headers: ah });
  expect(list.json().some((r: { id: string }) => r.id === requestId)).toBe(true);
  const review = (await app.inject({ method: 'GET', url: `/api/admin/account-deletions/${requestId}`, headers: ah })).json();
  expect(review.blocking_reasons).toEqual(['open_payments', 'unsettled_balance']);

  const fulfill = (payload: object) => app.inject({ method: 'POST', url: `/api/admin/account-deletions/${requestId}/fulfill`, headers: ah, payload });
  expect((await fulfill({ acknowledge_balances: true })).json().error.details.reasons).toEqual(['open_payments']);
  await db.update(paymentSessions).set({ state: 'failed' }).where(eq(paymentSessions.payment_ref, openRef));
  expect((await fulfill({})).json().error.details.reasons).toEqual(['unsettled_balance']);
  expect((await fulfill({ acknowledge_balances: true })).json().error.message).toBe('settlement_note_required');
  const done = await fulfill({ acknowledge_balances: true, note: 'kontor iadesi destek kaydinda' });
  expect(done.statusCode).toBe(200);
  expect(done.json().summary.listings_removed).toBe(1);
  expect(done.json().summary.listing_photos_deleted).toBe(1);
  expect(done.json().summary.avatar_assets_deleted).toBe(1);
  expect(await db.select().from(ilanPhotos).where(eq(ilanPhotos.ilan_id, listingId))).toHaveLength(0);
  expect(await db.select().from(storageAssets).where(eq(storageAssets.id, avatar.id))).toHaveLength(0);
  expect(await db.select().from(storageAssets).where(eq(storageAssets.id, siteAsset.id))).toHaveLength(1);
  await db.delete(storageAssets).where(eq(storageAssets.id, siteAsset.id));
  expect((await fulfill({ acknowledge_balances: true })).statusCode).toBe(409);

  const [u] = await db.select().from(users).where(eq(users.id, userId));
  expect(u.email).toBe(`deleted-${userId}@account-deleted.invalid`);
  expect(u.full_name).toBeNull();
  expect(u.phone).toBeNull();
  expect(u.is_active).toBe(0);
  const [l] = await db.select().from(ilanlar).where(eq(ilanlar.id, listingId));
  expect(l.status).toBe('removed');
  expect(l.contact_phone).toBe('');
  expect(l.contact_email).toBeNull();
  const [kept] = await db.select().from(paymentSessions).where(eq(paymentSessions.payment_ref, doneRef));
  expect(kept.user_id).toBe(userId);
  expect((await app.inject({ method: 'GET', url: URL, headers: h })).statusCode).toBe(401);
  expect((await loginUser(app, email, password)).status).not.toBe(200);
}, 30000);

it('admin can reject with a reason that the user sees; admin cannot fulfill own request', async () => {
  const admin = await registerAdminUser(app);
  const ah = authHeaders(admin.token!);
  const own = (await app.inject({ method: 'POST', url: URL, headers: ah, payload: { confirm_email: admin.email } })).json().request.id;
  const selfFulfill = await app.inject({ method: 'POST', url: `/api/admin/account-deletions/${own}/fulfill`, headers: ah, payload: {} });
  expect(selfFulfill.json().error.message).toBe('cannot_fulfill_own_request');
  const email = randomEmail();
  const { token } = await registerUser(app, { email, password: randomUUID() });
  const id = (await app.inject({ method: 'POST', url: URL, headers: authHeaders(token!), payload: { confirm_email: email } })).json().request.id;
  expect((await app.inject({ method: 'POST', url: `/api/admin/account-deletions/${id}/reject`, headers: ah, payload: {} })).statusCode).toBe(400);
  expect((await app.inject({ method: 'POST', url: `/api/admin/account-deletions/${id}/reject`, headers: ah, payload: { note: 'Acik ihtilaf sonuclanmali' } })).statusCode).toBe(200);
  const mine = (await app.inject({ method: 'GET', url: URL, headers: authHeaders(token!) })).json().request;
  expect(mine.status).toBe('rejected');
  expect(mine.review_note).toBe('Acik ihtilaf sonuclanmali');
}, 30000);
