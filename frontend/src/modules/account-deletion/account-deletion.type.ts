export type AccountDeletionStatus = "pending" | "cancelled" | "rejected" | "completed";

export interface AccountDeletionRequest {
  id: string;
  status: AccountDeletionStatus;
  source: "web" | "mobile";
  reason: string | null;
  requested_at: string;
  due_at: string;
  cancelled_at: string | null;
  completed_at: string | null;
  /** Yalniz reddedilen taleplerde dolu; kullaniciya gosterilen gerekce. */
  review_note: string | null;
}

export interface AccountDeletionResponse {
  request: AccountDeletionRequest | null;
  sla_days?: number;
}
