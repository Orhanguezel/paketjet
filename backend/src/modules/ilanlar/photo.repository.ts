import { randomUUID } from 'node:crypto';
import { and, eq, sql } from 'drizzle-orm';
import { db } from '@/db/client';
import { repoInvalidateDashboardCache, repoInvalidateIlanCache } from '@/modules/_shared';
import { ilanlar, ilanPhotos } from './schema';
import { listingEvents } from './event.schema';

export async function repoGetPhotoCount(ilanId: string, userId: string) {
  const [row] = await db.select({ id: ilanlar.id }).from(ilanlar)
    .where(and(eq(ilanlar.id, ilanId), eq(ilanlar.user_id, userId), sql`${ilanlar.status} <> 'removed'`)).limit(1);
  if (!row) return null;
  const [count] = await db.select({ total: sql<number>`COUNT(*)` }).from(ilanPhotos).where(eq(ilanPhotos.ilan_id, ilanId));
  return Number(count?.total ?? 0);
}

export async function repoGetOwnerPhotos(ilanId: string, userId: string) {
  const count = await repoGetPhotoCount(ilanId, userId);
  if (count === null) return null;
  return db.select().from(ilanPhotos).where(eq(ilanPhotos.ilan_id, ilanId)).orderBy(ilanPhotos.order);
}

export async function repoAttachPhoto(ilanId: string, userId: string, url: string) {
  const result = await db.transaction(async tx => {
    const [listing] = await tx.select({ id: ilanlar.id, status: ilanlar.status }).from(ilanlar)
      .where(and(eq(ilanlar.id, ilanId), eq(ilanlar.user_id, userId))).for('update');
    if (!listing || listing.status === 'removed') return null;
    const [count] = await tx.select({ total: sql<number>`COUNT(*)` }).from(ilanPhotos).where(eq(ilanPhotos.ilan_id, ilanId));
    const order = Number(count?.total ?? 0);
    if (order >= 8) return null;
    const row = { id: randomUUID(), ilan_id: ilanId, url, order };
    await tx.insert(ilanPhotos).values(row);
    if (listing.status === 'active') {
      await tx.update(ilanlar).set({ status: 'pending_approval' }).where(eq(ilanlar.id, ilanId));
      await tx.insert(listingEvents).values({ id: randomUUID(), ilan_id: ilanId, actor_id: userId, previous_status: 'active', status: 'pending_approval' });
    }
    return row;
  });
  if (result) { await repoInvalidateIlanCache(ilanId); await repoInvalidateDashboardCache([userId]); }
  return result;
}

export async function repoRemovePhoto(ilanId: string, photoId: string, userId: string) {
  const row = await db.transaction(async tx => {
    const [listing] = await tx.select({ id: ilanlar.id }).from(ilanlar)
      .where(and(eq(ilanlar.id, ilanId), eq(ilanlar.user_id, userId))).for('update');
    if (!listing) return null;
    const [photo] = await tx.select().from(ilanPhotos)
      .where(and(eq(ilanPhotos.id, photoId), eq(ilanPhotos.ilan_id, ilanId))).limit(1);
    if (!photo) return null;
    await tx.delete(ilanPhotos).where(eq(ilanPhotos.id, photoId));
    return photo;
  });
  if (row) await repoInvalidateIlanCache(ilanId);
  return row;
}

export async function repoOrderPhotos(ilanId: string, userId: string, ids: string[]) {
  const result = await db.transaction(async tx => {
    const [listing] = await tx.select({ id: ilanlar.id }).from(ilanlar)
      .where(and(eq(ilanlar.id, ilanId), eq(ilanlar.user_id, userId))).for('update');
    if (!listing) return null;
    const rows = await tx.select({ id: ilanPhotos.id }).from(ilanPhotos).where(eq(ilanPhotos.ilan_id, ilanId));
    if (rows.length !== ids.length || rows.some(row => !ids.includes(row.id))) return null;
    for (const [order, photoId] of ids.entries()) {
      await tx.update(ilanPhotos).set({ order }).where(and(eq(ilanPhotos.ilan_id, ilanId), eq(ilanPhotos.id, photoId)));
    }
    return ids;
  });
  if (result) await repoInvalidateIlanCache(ilanId);
  return result;
}
