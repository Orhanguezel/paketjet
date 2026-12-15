// src/modules/accountDeletion/schema.ts — hesap silme talepleri (078_account_deletion_requests.sql)
import { mysqlTable, char, varchar, datetime, json, index } from 'drizzle-orm/mysql-core';
import { sql } from 'drizzle-orm';

export const accountDeletionStatuses = ['pending', 'cancelled', 'rejected', 'completed'] as const;
export type AccountDeletionStatus = (typeof accountDeletionStatuses)[number];

export const accountDeletionRequests = mysqlTable('account_deletion_requests', {
  id: char('id', { length: 36 }).primaryKey().notNull(),
  user_id: char('user_id', { length: 36 }).notNull(),
  status: varchar('status', { length: 16 }).notNull().default('pending').$type<AccountDeletionStatus>(),
  source: varchar('source', { length: 16 }).notNull().default('web'),
  reason: varchar('reason', { length: 500 }),
  requested_at: datetime('requested_at', { fsp: 3 }).notNull().default(sql`CURRENT_TIMESTAMP(3)`),
  due_at: datetime('due_at', { fsp: 3 }).notNull(),
  cancelled_at: datetime('cancelled_at', { fsp: 3 }),
  reviewed_by: char('reviewed_by', { length: 36 }),
  reviewed_at: datetime('reviewed_at', { fsp: 3 }),
  review_note: varchar('review_note', { length: 500 }),
  completed_at: datetime('completed_at', { fsp: 3 }),
  retention_summary: json('retention_summary'),
  created_at: datetime('created_at', { fsp: 3 }).notNull().default(sql`CURRENT_TIMESTAMP(3)`),
  updated_at: datetime('updated_at', { fsp: 3 }).notNull().default(sql`CURRENT_TIMESTAMP(3)`).$onUpdateFn(() => new Date()),
}, (t) => [index('idx_account_deletion_user').on(t.user_id), index('idx_account_deletion_status_due').on(t.status, t.due_at)]);

export type AccountDeletionRequest = typeof accountDeletionRequests.$inferSelect;
