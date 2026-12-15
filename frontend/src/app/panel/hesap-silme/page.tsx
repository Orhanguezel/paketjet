"use client";
import { useEffect, useState } from "react";
import { Button } from "@/components/ui/Button";
import { ApiError } from "@/lib/api-client";
import { formatDate } from "@/lib/utils";
import { useAuthStore } from "@/modules/auth/auth.store";
import { DeletionPolicy } from "@/modules/account-deletion/components/DeletionPolicy";
import { cancelDeletionRequest, deletionErrorMessage, getMyDeletionRequest } from "@/modules/account-deletion/account-deletion.service";
import type { AccountDeletionResponse } from "@/modules/account-deletion/account-deletion.type";
import RequestForm from "./request-form";

export default function HesapSilmePanelPage() {
  const email = useAuthStore((s) => s.user?.email ?? "");
  const [data, setData] = useState<AccountDeletionResponse | null>(null),
    [busy, setBusy] = useState(false),
    [error, setError] = useState("");

  useEffect(() => {
    getMyDeletionRequest().then(setData).catch(() => setError(deletionErrorMessage()));
  }, []);

  async function cancel() {
    setBusy(true);
    setError("");
    try {
      setData(await cancelDeletionRequest());
    } catch (err) {
      setError(deletionErrorMessage(err instanceof ApiError ? err.code : undefined));
    } finally {
      setBusy(false);
    }
  }

  const request = data?.request ?? null;
  const pending = request?.status === "pending";
  return (
    <div className="max-w-3xl">
      <h1 className="text-3xl font-bold tracking-tight">Hesabımı sil</h1>
      <p className="mt-3 text-muted">Hesabını ve kişisel verilerini silme talebini buradan oluşturabilir ve izleyebilirsin.</p>
      {error && <p role="alert" className="mt-4 text-sm text-danger">{error}</p>}
      {pending && (
        <div role="status" className="profile-section mt-6">
          <h2 className="text-xl font-semibold">Talebin alındı</h2>
          <p className="mt-2">
            {formatDate(request.requested_at)} tarihinde oluşturduğun talep inceleniyor. En geç {formatDate(request.due_at)} tarihine kadar
            yerine getirilecek. Bu tarihe kadar hesabını kullanmaya devam edebilir veya talebini geri alabilirsin.
          </p>
          <Button className="mt-4" variant="outline" loading={busy} onClick={cancel}>Talebimi geri al</Button>
        </div>
      )}
      {request?.status === "rejected" && (
        <p className="mt-6 rounded-lg border border-border p-4 text-sm">
          Önceki talebin tamamlanamadı: {request.review_note}. Engel ortadan kalktığında yeniden talep oluşturabilirsin.
        </p>
      )}
      {data && !pending && email && <RequestForm email={email} onCreated={setData} />}
      <div className="mt-10">
        <DeletionPolicy slaDays={data?.sla_days} />
      </div>
    </div>
  );
}
