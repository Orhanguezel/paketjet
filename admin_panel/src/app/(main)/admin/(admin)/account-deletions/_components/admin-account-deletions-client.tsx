"use client";

import { useState } from "react";

import { ChevronRight, RefreshCcw, UserX } from "lucide-react";

import { AdminPageHeader } from "@/components/admin/admin-page";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { useListAccountDeletionsQuery } from "@/integrations/hooks";
import { ACCOUNT_DELETION_STATUS_LABELS, type AccountDeletionStatus } from "@/integrations/shared";

import { AccountDeletionDetail } from "./account-deletion-detail";

type Filter = AccountDeletionStatus | "all";
const tabs: { key: Filter; label: string }[] = [
  { key: "pending", label: "Bekleyen" },
  { key: "completed", label: "Tamamlanan" },
  { key: "rejected", label: "Reddedilen" },
  { key: "cancelled", label: "Geri alınan" },
  { key: "all", label: "Tümü" },
];

export default function AdminAccountDeletionsClient() {
  const [filter, setFilter] = useState<Filter>("pending");
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const {
    data = [],
    isLoading,
    isError,
    refetch,
  } = useListAccountDeletionsQuery(filter === "all" ? undefined : { status: filter });

  return (
    <div className="space-y-5">
      <AdminPageHeader
        title="Hesap silme talepleri"
        description="Talepler en geç 30 gün içinde sonuçlandırılır. Ödeme ve satın alma kayıtları silinmez, anonim kimliğe bağlı kalır."
        actions={
          <Button variant="outline" onClick={() => refetch()} disabled={isLoading}>
            <RefreshCcw size={16} /> Yenile
          </Button>
        }
      />
      <fieldset className="flex flex-wrap gap-2">
        <legend className="sr-only">Talep durumu filtresi</legend>
        {tabs.map((tab) => (
          <Button
            key={tab.key}
            size="sm"
            variant={filter === tab.key ? "default" : "outline"}
            aria-pressed={filter === tab.key}
            onClick={() => {
              setFilter(tab.key);
              setSelectedId(null);
            }}
          >
            {tab.label}
          </Button>
        ))}
      </fieldset>
      <Card className="gap-0 overflow-hidden p-0">
        {isError ? (
          <div className="flex flex-col items-center gap-3 px-6 py-14 text-center">
            <p role="alert" className="text-destructive text-sm">
              Talepler yüklenemedi.
            </p>
            <Button variant="outline" onClick={() => refetch()}>
              Tekrar dene
            </Button>
          </div>
        ) : isLoading ? (
          <div className="py-14 text-center text-muted-foreground text-sm">Talepler yükleniyor…</div>
        ) : data.length === 0 ? (
          <div className="flex flex-col items-center gap-3 px-6 py-14 text-center">
            <UserX size={30} className="text-primary" />
            <h2 className="font-semibold">Bu durumda talep yok</h2>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left text-sm">
              <thead className="bg-muted/70 text-muted-foreground text-xs">
                <tr>
                  <th className="px-4 py-3 font-semibold sm:px-5">Kullanıcı</th>
                  <th className="hidden px-5 py-3 font-semibold sm:table-cell">Durum</th>
                  <th className="hidden px-5 py-3 font-semibold md:table-cell">Talep / son tarih</th>
                  <th className="px-4 py-3 text-right font-semibold sm:px-5">İşlem</th>
                </tr>
              </thead>
              <tbody>
                {data.map((item) => (
                  <tr
                    key={item.id}
                    className="cursor-pointer border-border border-t transition-colors hover:bg-muted/40"
                    onClick={() => setSelectedId(item.id)}
                  >
                    <td className="min-w-0 px-4 py-4 sm:px-5">
                      <strong className="block font-semibold text-foreground">
                        {item.user_full_name || "İsimsiz kullanıcı"}
                      </strong>
                      <span className="block break-all text-muted-foreground text-xs">{item.user_email}</span>
                    </td>
                    <td className="hidden px-5 py-4 sm:table-cell">
                      <Badge
                        variant={item.overdue ? "destructive" : item.status === "pending" ? "secondary" : "outline"}
                      >
                        {item.overdue ? "Süresi geçti" : ACCOUNT_DELETION_STATUS_LABELS[item.status]}
                      </Badge>
                    </td>
                    <td className="hidden whitespace-nowrap px-5 py-4 text-muted-foreground md:table-cell">
                      {new Date(item.requested_at).toLocaleDateString("tr-TR")} →{" "}
                      {new Date(item.due_at).toLocaleDateString("tr-TR")}
                    </td>
                    <td className="px-4 py-4 text-right sm:px-5">
                      <Button type="button" variant="ghost" size="sm" onClick={() => setSelectedId(item.id)}>
                        <span className="hidden sm:inline">İncele</span>
                        <ChevronRight size={15} />
                      </Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>
      <AccountDeletionDetail id={selectedId} onClose={() => setSelectedId(null)} />
    </div>
  );
}
