"use client";
import { useState } from "react";
import { Input } from "@/components/ui/Input";
import { Button } from "@/components/ui/Button";
import { ApiError } from "@/lib/api-client";
import { deletionRequestFormSchema } from "@/modules/account-deletion/account-deletion.schema";
import { createDeletionRequest, deletionErrorMessage } from "@/modules/account-deletion/account-deletion.service";
import type { AccountDeletionResponse } from "@/modules/account-deletion/account-deletion.type";

export default function RequestForm({ email, onCreated }: { email: string; onCreated: (r: AccountDeletionResponse) => void }) {
  const [confirmEmail, setConfirmEmail] = useState(""),
    [reason, setReason] = useState(""),
    [acknowledged, setAcknowledged] = useState(false),
    [busy, setBusy] = useState(false),
    [error, setError] = useState("");

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    const parsed = deletionRequestFormSchema(email).safeParse({ confirm_email: confirmEmail, reason: reason || undefined, acknowledged });
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message ?? "Formu kontrol et.");
      return;
    }
    setBusy(true);
    try {
      onCreated(await createDeletionRequest({ confirm_email: parsed.data.confirm_email, reason: parsed.data.reason }));
    } catch (err) {
      setError(deletionErrorMessage(err instanceof ApiError ? err.code : undefined));
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={submit} className="profile-section mt-8 space-y-4">
      <h2 className="text-xl font-semibold">Silme talebi oluştur</h2>
      <Input
        label="Onay için hesabının e-posta adresini yaz"
        type="email"
        value={confirmEmail}
        autoComplete="off"
        disabled={busy}
        hint={email}
        onChange={(e) => setConfirmEmail(e.target.value)}
      />
      <label className="block text-sm font-medium">
        Neden ayrılıyorsun? (isteğe bağlı)
        <textarea
          className="mt-2 w-full rounded-lg border border-border bg-surface p-3 text-sm"
          rows={3}
          maxLength={500}
          value={reason}
          disabled={busy}
          onChange={(e) => setReason(e.target.value)}
        />
      </label>
      <label className="flex items-start gap-3 text-sm">
        <input type="checkbox" className="mt-1" checked={acknowledged} disabled={busy} onChange={(e) => setAcknowledged(e.target.checked)} />
        <span>Hesabımın kalıcı olarak anonimleştirileceğini ve yasal olarak saklanması gereken kayıtların silinmeyeceğini okudum.</span>
      </label>
      {error && <p role="alert" className="text-sm text-danger">{error}</p>}
      <Button type="submit" variant="danger" loading={busy}>Hesabımı silme talebi gönder</Button>
    </form>
  );
}
