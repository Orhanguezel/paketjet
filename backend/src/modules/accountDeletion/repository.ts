// src/modules/accountDeletion/repository.ts — talep okuma/yazma (kullanici + admin listeleri)
import { db } from '@/db/client';
import { randomUUID } from 'crypto';
import { and, desc, eq, sql } from 'drizzle-orm';
import { users } from '@/modules/auth/schema';
import { accountDeletionRequests, type AccountDeletionStatus } from './schema';

/** Talep ile anonimlestirme arasindaki azami sure (KVKK m.13: 30 gun). */
export const DELETION_SLA_DAYS = 30;

export async function repoGetLatestDeletionRequest(userId: string) {
  const [row] = await db.select().from(accountDeletionRequests)
    .where(eq(accountDeletionRequests.user_id, userId))
    .orderBy(desc(accountDeletionRequests.requested_at)).limit(1);
  return row ?? null;
}

export async function repoGetPendingDeletionRequest(userId: string) {
  const [row] = await db.select().from(accountDeletionRequests)
    .where(and(eq(accountDeletionRequests.user_id, userId), eq(accountDeletionRequests.status, 'pending'))).limit(1);
  return row ?? null;
}

export async function repoCreateDeletionRequest(data: { user_id: string; source: string; reason?: string | null }) {
  const now = new Date();
  const id = randomUUID();
  await db.insert(accountDeletionRequests).values({
    id,
    user_id: data.user_id,
    source: data.source,
    reason: data.reason || null,
    requested_at: now,
    due_at: new Date(now.getTime() + DELETION_SLA_DAYS * 86_400_000),
  });
  return id;
}

export async function repoCancelPendingDeletionRequest(userId: string) {
  const res = await db.update(accountDeletionRequests)
    .set({ status: 'cancelled', cancelled_at: new Date() })
    .where(and(eq(accountDeletionRequests.user_id, userId), eq(accountDeletionRequests.status, 'pending')));
  return Number((res as unknown as [{ affectedRows?: number }])[0]?.affectedRows ?? 0);
}

const adminColumns = {
  id: accountDeletionRequests.id,
  user_id: accountDeletionRequests.user_id,
  status: accountDeletionRequests.status,
  source: accountDeletionRequests.source,
  reason: accountDeletionRequests.reason,
  requested_at: accountDeletionRequests.requested_at,
  due_at: accountDeletionRequests.due_at,
  cancelled_at: accountDeletionRequests.cancelled_at,
  reviewed_by: accountDeletionRequests.reviewed_by,
  reviewed_at: accountDeletionRequests.reviewed_at,
  review_note: accountDeletionRequests.review_note,
  completed_at: accountDeletionRequests.completed_at,
  retention_summary: accountDeletionRequests.retention_summary,
  user_email: users.email,
  user_full_name: users.full_name,
  overdue: sql<number>`(${accountDeletionRequests.status} = 'pending' AND ${accountDeletionRequests.due_at} < CURRENT_TIMESTAMP(3))`,
};

export async function repoAdminListDeletionRequests(params: { status?: AccountDeletionStatus; limit: number; offset: number }) {
  const where = params.status ? eq(accountDeletionRequests.status, params.status) : undefined;
  const items = await db.select(adminColumns).from(accountDeletionRequests)
    .innerJoin(users, eq(users.id, accountDeletionRequests.user_id))
    .where(where)
    .orderBy(sql`${accountDeletionRequests.status} = 'pending' DESC`, accountDeletionRequests.due_at)
    .limit(params.limit).offset(params.offset);
  const [{ total }] = await db.select({ total: sql<number>`COUNT(*)` }).from(accountDeletionRequests).where(where);
  return { items: items.map((r) => ({ ...r, overdue: Boolean(Number(r.overdue)) })), total: Number(total) };
}

export async function repoAdminGetDeletionRequest(id: string) {
  const [row] = await db.select(adminColumns).from(accountDeletionRequests)
    .innerJoin(users, eq(users.id, accountDeletionRequests.user_id))
    .where(eq(accountDeletionRequests.id, id)).limit(1);
  return row ? { ...row, overdue: Boolean(Number(row.overdue)) } : null;
}

export async function repoRejectDeletionRequest(id: string, adminId: string, note: string) {
  const res = await db.update(accountDeletionRequests)
    .set({ status: 'rejected', reviewed_by: adminId, reviewed_at: new Date(), review_note: note })
    .where(and(eq(accountDeletionRequests.id, id), eq(accountDeletionRequests.status, 'pending')));
  return Number((res as unknown as [{ affectedRows?: number }])[0]?.affectedRows ?? 0);
}
