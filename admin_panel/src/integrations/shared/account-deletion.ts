// src/integrations/shared/account-deletion.ts
export const ACCOUNT_DELETION_ADMIN_BASE = "/admin/account-deletions";

export type AccountDeletionStatus = "pending" | "cancelled" | "rejected" | "completed";
export type AccountDeletionBlockers = {
  open_payments: number;
  open_disputes: number;
  credit_balance: number;
  wallet_balance: number;
};

export type AccountDeletionItem = {
  id: string;
  user_id: string;
  status: AccountDeletionStatus;
  source: string;
  reason: string | null;
  requested_at: string;
  due_at: string;
  reviewed_at: string | null;
  review_note: string | null;
  completed_at: string | null;
  retention_summary: Record<string, unknown> | null;
  user_email: string;
  user_full_name: string | null;
  overdue: boolean;
};

export type AccountDeletionReview = AccountDeletionItem & {
  blockers: AccountDeletionBlockers | null;
  blocking_reasons: string[];
};

export const ACCOUNT_DELETION_STATUS_LABELS: Record<AccountDeletionStatus, string> = {
  pending: "Bekliyor",
  cancelled: "Geri alındı",
  rejected: "Reddedildi",
  completed: "Tamamlandı",
};

export const ACCOUNT_DELETION_BLOCKER_LABELS: Record<string, string> = {
  open_payments: "Sonuçlanmamış ödeme işlemi var",
  open_disputes: "Açık ihtilaf var",
  unsettled_balance: "Kalan kontör/bakiye var — iade veya feragat teyidi gerekli",
};
