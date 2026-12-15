import { eq, sql } from 'drizzle-orm';
import { db } from '@/db/client';
import { ilanlar } from './schema';
import { getUserIlanOrder } from './helpers';

export async function repoGetUserIlansPage(userId: string, page: number, limit: number) {
  const [rows, [count]] = await Promise.all([
    db.select().from(ilanlar).where(eq(ilanlar.user_id, userId)).orderBy(getUserIlanOrder()).limit(limit).offset((page - 1) * limit),
    db.select({ total: sql<number>`COUNT(*)` }).from(ilanlar).where(eq(ilanlar.user_id, userId)),
  ]);
  return { data: rows, page, limit, total: Number(count?.total ?? 0) };
}
