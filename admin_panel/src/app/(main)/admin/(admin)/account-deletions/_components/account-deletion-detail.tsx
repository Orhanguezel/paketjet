"use client";

import { useState } from "react";

import { Check, X } from "lucide-react";
import { toast } from "sonner";

import { AdminDetailDrawer } from "@/components/admin/admin-detail-drawer";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import {
  useFulfillAccountDeletionMutation,
  useGetAccountDeletionQuery,
  useRejectAccountDeletionMutation,
} from "@/integrations/hooks";
import { ACCOUNT_DELETION_BLOCKER_LABELS, ACCOUNT_DELETION_STATUS_LABELS } from "@/integrations/shared";

export function AccountDeletionDetail({ id, onClose }: { id: string | null; onClose: () => void }) {
  const { data: item } = useGetAccountDeletionQuery(id ?? "", { skip: !id });
  const [fulfill, { isLoading: fulfilling }] = useFulfillAccountDeletionMutation();
  const [reject, { isLoading: rejecting }] = useRejectAccountDeletionMutation();
  const [note, setNote] = useState("");
  const [ack, setAck] = useState(false);
  const busy = fulfilling || rejecting;
  const current = item && item.id === id ? item : null;
  const b = current?.blockers;
  const hardBlocked = Boolean(current?.blocking_reasons.some((r) => r !== "unsettled_balance"));
  const needsAck = Boolean(current?.blocking_reasons.includes("unsettled_balance"));

  function close() {
    setNote("");
    setAck(false);
    onClose();
  }

  async function run(kind: "fulfill" | "reject") {
    if (!current) return;
    if (kind === "reject" && note.trim().length < 3)
      return void toast.error("Ret gerekçesi zorunludur; kullanıcı bunu görür.");
    if (kind === "fulfill" && needsAck && ack && !note.trim())
      return void toast.error("Bakiye için yapılan iade veya feragat işlemini not edin.");
    if (
      kind === "fulfill" &&
      !window.confirm("Hesap kalıcı olarak anonimleştirilecek. Bu işlem geri alınamaz. Devam edilsin mi?")
    )
      return;
    try {
      if (kind === "fulfill")
        await fulfill({ id: current.id, note: note.trim() || undefined, acknowledge_balances: ack }).unwrap();
      else await reject({ id: current.id, note: note.trim() }).unwrap();
      toast.success(kind === "fulfill" ? "Hesap anonimleştirildi." : "Talep reddedildi.");
      close();
    } catch {
      toast.error("İşlem tamamlanamadı; engelleri kontrol edip tekrar deneyin.");
    }
  }

  return (
    <AdminDetailDrawer
      open={Boolean(id)}
      onOpenChange={(open) => {
        if (!open && !busy) close();
      }}
      eyebrow="Hesap silme talebi"
      title={current?.user_full_name || "İsimsiz kullanıcı"}
      description={current?.user_email}
      footer={
        current?.status === "pending" && (
          <div className="flex w-full flex-col gap-3">
            <Textarea
              aria-label="Not"
              rows={3}
              maxLength={500}
              placeholder="Not (ret veya bakiye teyidi için zorunlu)"
              value={note}
              onChange={(e) => setNote(e.target.value)}
            />
            {needsAck && (
              <label className="flex items-start gap-2 text-sm">
                <input type="checkbox" className="mt-1" checked={ack} onChange={(e) => setAck(e.target.checked)} />
                Kalan kontör/bakiye için iade veya feragat kullanıcıyla ayrıca sonuçlandırıldı.
              </label>
            )}
            <div className="flex justify-end gap-2">
              <Button variant="outline" disabled={busy} onClick={() => run("reject")}>
                <X size={16} /> Reddet
              </Button>
              <Button
                variant="destructive"
                disabled={busy || hardBlocked || (needsAck && (!ack || !note.trim()))}
                onClick={() => run("fulfill")}
              >
                <Check size={16} /> Anonimleştir ve tamamla
              </Button>
            </div>
          </div>
        )
      }
    >
      {current && (
        <dl className="space-y-4 text-sm">
          <div>
            <dt className="text-muted-foreground">Durum</dt>
            <dd>
              {ACCOUNT_DELETION_STATUS_LABELS[current.status]}
              {current.overdue ? " — süresi geçti" : ""}
            </dd>
          </div>
          <div>
            <dt className="text-muted-foreground">Talep / son tarih</dt>
            <dd>
              {new Date(current.requested_at).toLocaleString("tr-TR")} →{" "}
              {new Date(current.due_at).toLocaleString("tr-TR")} ({current.source})
            </dd>
          </div>
          {current.reason && (
            <div>
              <dt className="text-muted-foreground">Kullanıcının notu</dt>
              <dd className="whitespace-pre-wrap">{current.reason}</dd>
            </div>
          )}
          {b && (
            <div>
              <dt className="text-muted-foreground">Kontroller</dt>
              <dd>
                Açık ödeme: {b.open_payments} · Açık ihtilaf: {b.open_disputes} · Kontör: {b.credit_balance} · Eski TL
                bakiye: {b.wallet_balance}
              </dd>
              {current.blocking_reasons.map((r) => (
                <dd key={r} className="mt-1 text-destructive">
                  {ACCOUNT_DELETION_BLOCKER_LABELS[r] ?? r}
                </dd>
              ))}
            </div>
          )}
          {current.review_note && (
            <div>
              <dt className="text-muted-foreground">İnceleme notu</dt>
              <dd>{current.review_note}</dd>
            </div>
          )}
          {current.retention_summary && (
            <div>
              <dt className="text-muted-foreground">Sonuç özeti</dt>
              <dd>
                <pre className="overflow-x-auto rounded bg-muted p-3 text-xs">
                  {JSON.stringify(current.retention_summary, null, 2)}
                </pre>
              </dd>
            </div>
          )}
        </dl>
      )}
    </AdminDetailDrawer>
  );
}
