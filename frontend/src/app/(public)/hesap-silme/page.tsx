import type { Metadata } from "next";
import Link from "next/link";
import { ROUTES } from "@/config/routes";
import { BreadcrumbSchema } from "@/components/JsonLd";
import { DeletionPolicy } from "@/modules/account-deletion/components/DeletionPolicy";

const SITE = (process.env.NEXT_PUBLIC_SITE_URL ?? "").replace(/\/$/, "");

// Uygulama magazalarinin istedigi, uygulama disindan erisilebilen hesap silme adresi.
export const metadata: Metadata = {
  title: "Hesap silme talebi",
  description: "Hesabının ve kişisel verilerinin silinmesini nasıl talep edeceğin, nelerin silindiği ve yasal olarak nelerin saklandığı.",
  alternates: { canonical: `${SITE}${ROUTES.static.hesapSilme}` },
};

export default function HesapSilmePage() {
  return (
    <section className="site-container py-10">
      <BreadcrumbSchema items={[{ name: "Anasayfa", url: "/" }, { name: "Hesap silme" }]} />
      <div className="max-w-3xl">
        <h1 className="site-page-title">Hesabını silme talebi</h1>
        <p className="mt-4 text-lg leading-8 text-muted">
          Hesabın ve kişisel verilerin için web sitesinden veya mobil uygulamadan, hesabına giriş yaparak silme talebi oluşturabilirsin.
        </p>
        <div className="mt-6 flex flex-wrap gap-3">
          <Link href={ROUTES.panel.hesapSilme} className="rounded-lg bg-action px-5 py-3 font-semibold text-white hover:bg-brand-dark">
            Giriş yap ve talep oluştur
          </Link>
          <Link href={ROUTES.static.iletisim} className="rounded-lg border border-border px-5 py-3 font-semibold hover:border-brand">
            Hesabıma giremiyorum
          </Link>
        </div>
        <p className="mt-3 text-sm text-muted">
          Hesabına giremiyorsan iletişim formundan, hesabına kayıtlı e-posta adresiyle yaz; kimliğini doğruladıktan sonra
          talebini biz oluştururuz.
        </p>
        <div className="mt-10">
          <DeletionPolicy />
        </div>
      </div>
    </section>
  );
}
