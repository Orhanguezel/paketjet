// src/modules/accountDeletion/validation.ts
import { z } from 'zod';
import { accountDeletionStatuses } from './schema';

/** Kullanici talebi: hesabin e-postasini yeniden yazarak onaylar (Google ile girenlerde de calisir). */
export const createDeletionRequestSchema = z.object({
  confirm_email: z.string().trim().min(3).max(255),
  reason: z.string().trim().max(500).optional(),
  source: z.enum(['web', 'mobile']).default('web'),
});

export const adminListDeletionSchema = z.object({
  status: z.enum(accountDeletionStatuses).optional(),
});

export const adminFulfillDeletionSchema = z.object({
  note: z.string().trim().max(500).optional(),
  /** Kalan kontor/bakiye varsa admin bunun ayrica ele alindigini (iade/feragat) teyit etmek zorundadir. */
  acknowledge_balances: z.boolean().default(false),
});

export const adminRejectDeletionSchema = z.object({
  note: z.string().trim().min(3).max(500),
});

export type CreateDeletionRequestInput = z.infer<typeof createDeletionRequestSchema>;
