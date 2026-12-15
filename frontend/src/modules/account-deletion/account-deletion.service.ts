import { apiDelete, apiGet, apiPost } from "@/lib/api-client";
import { API } from "@/config/api-endpoints";
import type { AccountDeletionResponse } from "./account-deletion.type";

export const getMyDeletionRequest = () => apiGet<AccountDeletionResponse>(API.account.deletionRequest);

export const createDeletionRequest = (body: { confirm_email: string; reason?: string }) =>
  apiPost<AccountDeletionResponse>(API.account.deletionRequest, { ...body, source: "web" });

export const cancelDeletionRequest = () => apiDelete<AccountDeletionResponse>(API.account.deletionRequest);

const MESSAGES: Record<string, string> = {
  confirm_email_mismatch: "Yazdığın e-posta hesabınla eşleşmiyor.",
  deletion_request_already_pending: "Zaten bekleyen bir silme talebin var.",
  no_pending_deletion_request: "Geri alınacak bekleyen bir talep yok.",
};

export const deletionErrorMessage = (code?: string) =>
  (code && MESSAGES[code]) || "İşlem şu anda tamamlanamadı. Biraz sonra tekrar dene.";
