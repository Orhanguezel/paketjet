# CEKLIST-CODEX — İmplementasyon / Temizlik İşleri

> **9 Eylül 2026 güncellemesi:** Teknik düzeltme ve tasarım yenilemesinin güncel yürütme listesi [CEKLIST-IYILESTIRME-VE-TASARIM.md](CEKLIST-IYILESTIRME-VE-TASARIM.md). Bu belgedeki eski durum/dağıtım varsayımları güncel raporla doğrulanmadan uygulanmaz; kesin iş modeli `YAPILACAKLAR.md` §0 referansıdır.

> Kaynak: [DENETIM-RAPORU.md](DENETIM-RAPORU.md) (2026-07-12). Bu liste Codex için **mekanik implementasyon ve temizlik** işleridir. Mimari/güvenlik kararları [CEKLIST-OPUS.md](CEKLIST-OPUS.md)'ta — oradaki Faz 2-3 kararlarına bağımlı maddeler ⏸ ile işaretli, karar gelmeden başlama.
> Kurallar: CLAUDE.md standartları (router 30 satır, dosya 200 satır, repo* prefix, controller'da DB yok, hardcode yasak). Her blok sonunda `bun x tsc --noEmit` temiz olmalı.

---

## BLOK A — Frontend Ölü Kod Temizliği (bağımsız, hemen başlanabilir)

- [ ] A1. Ölü modülleri sil: `frontend/src/modules/rating/`, `frontend/src/modules/subscription/`, `frontend/src/modules/dashboard/` (hiçbir canlı sayfa kullanmıyor).
- [ ] A2. Bayat test dosyalarını sil (şu an tsc hatası veriyorlar): `frontend/src/modules/booking/__tests__/booking.test.tsx`, `frontend/src/modules/wallet/__tests__/wallet.test.tsx`. Yerine canlı akış için asgari testler: purchases servisi (hak → 402 → kart fallback) + RevealAside form validasyonu.
- [ ] A3. Orphan panel bileşenlerini sil: `app/panel/musteri/_components/BookingList.tsx`, `RatingForm.tsx`, `app/panel/tasiyici/_components/TaleplerTab.tsx`, `GecmisTab.tsx`, `IlanlarimTab.tsx`.
- [ ] A4. Ölü route loading'lerini sil: `panel/cuzdan/loading.tsx`, `panel/musteri/loading.tsx`, `panel/tasiyici/loading.tsx`. Canlı route'lara skeleton `loading.tsx` ekle: `panel/ilanlarim/`, `panel/satin-aldiklarim/`, `panel/ilan-alma-hakki/`.
- [ ] A5. `config/routes.ts` ölü anahtarları temizle: `takip`, `ilanlar.yeni`, `dashboard.*`; `panel.musteri`/`panel.tasiyici` sadece redirect hedefi olarak kalıyorsa yorum düş.
- [ ] A6. `modules/ilan/ilan.type.ts`: `total_capacity_kg`, `available_capacity_kg`, `price_per_kg`, `contact_phone/email/name/address` alanlarını tipten çıkar (public API artık döndürmüyor; reveal cevabının ayrı tipi var). `ilan.schema.ts`'ten kullanılmayan `ilanTakipSchema` + eski `ilanCreateSchema`'yı kaldır.
- [ ] A7. `wallet.type.ts:2` union'daki `"withdrawal"` değerini ve `admin.service.ts:253` "Wallet & Withdrawals" yorumunu temizle. ⏸ `modules/booking/` ve `modules/wallet/` modüllerinin tamamen silinmesi Opus Faz 3.2 (frontend admin kararı) sonrası.
- [ ] A8. `console.log/error` kalıntılarını temizle (49 adet) — kullanıcıya yansıması gereken hatalarda toast/error state, gerisi silinir. Örn: `panel/ilan-alma-hakki/page.tsx:28,42`.

## BLOK B — Metin/İçerik Düzeltmeleri (bağımsız, hemen)

- [ ] B1. **llms.txt rolleri düzelt** — `app/llms.txt/route.ts:8`: "**Taşıyıcılar** ücretsiz güzergah ilanı açar; **göndericiler** taşıyıcının iletişim bilgisine erişmek için 50 TL öder veya 1 ilan alma hakkı kullanır."
- [ ] B2. Eski model pazarlama kopyaları: `(public)/page.tsx:80` ("Rezervasyonunu onayla…" → iletişim-erişim akışı), `giris-client.tsx:169` ("Anlık kargo takibi" → gerçek değer önerisi), `giris/page.tsx:14` + `uye-ol/page.tsx:14` meta description'lardaki "rezervasyon", `(public)/destek/page.tsx:12`. Metinler DB'den geliyorsa seed'i güncelle, TSX'te ise TSX'i.
- [ ] B3. `sitemap.ts:49-53` hardcoded blog/rota slug'ları → customPages/rota API'sinden dinamik üret.
- [ ] B4. İlan düzenleme akışını bağla: `/panel/ilanlarim` kartlarına "Düzenle" linki ekle; `panel/tasiyici/ilanlar/[id]/duzenle` sayfasını `panel/ilanlarim/[id]/duzenle`'ye taşı, eskisine redirect bırak.
- [ ] B5. Backend hardcoded `|| 'tr'` fallback'leri (`customPages/controller.ts:22,34`, `categories/repository.ts:18,65,149`, `support/repository.ts:33`, `siteSettings/service.ts:74,85`) → `core/i18n.ts` runtime default'una bağla.

## BLOK C — admin_panel Temizlik & Eksik Ekranlar

- [ ] C1. Kırık route'ları düzelt: `/admin/mail` ve `/admin/notifications` — ya `page.tsx` ekle (mail: gönderim logu/test; notifications: duyuru listesi) ya dizinleri + sidebar/locale referanslarını tamamen kaldır. (Öneri: notifications ekranını yap, mail'i kaldır — mail ayarları site-settings SMTP tab'ında zaten var.)
- [ ] C2. ⏸ (Opus 3.1 sonrası) Booking kalıntılarını sil: `bookings-admin-endpoints.ts`, `shared/bookings*.ts`, `hooks.ts:184-186` booking hook export'ları, `tags.ts` booking tag'i, `locale/tr/admin/bookings.json`.
- [ ] C3. ⏸ (Opus 2.3 sonrası) Wallet ekranını yeni modele çevir: `/admin/wallet` → "Kontör Yönetimi": kullanıcı bazında kalan hak, `credit_ledger` geçmişi, manuel kontör tanımla/iade et (adet, TL değil). `total_withdrawn`/payout alanları kaldırılır.
- [ ] C4. Disputes ekranını lead modeline uyarla: escrow dili ("beyan edilen ürün değeri tavanıyla takip") → "taraflar arası ihtilaf kaydı"; `booking_id` referanslarını kaldır, `purchase_id`/`ilan_id` esas olur. Hardcoded Türkçe metinleri locale dosyasına taşı (i18n kuralı).
- [ ] C5. Reports'u purchases bazlı yeniden yaz: booking KPI'ları (`bookings_total`, `delivered_bookings`, `success_rate`) yerine → günlük/aylık satın alma adedi, kontör vs tekil ödeme kırılımı, ciro (₺), en çok satan güzergahlar. Backend'de gereken endpoint'i `purchases/admin.controller.ts`'e ekle (repo fonksiyonları `repo*` prefix).
- [ ] C6. İlan statülerine `sold` ekle: `admin-ilanlar-client.tsx:70-74,158-161` statü filtre + rozet listesine "Satıldı"; satılan ilan detayında alıcı + satış zamanı göster.
- [ ] C7. Purchases listesi güçlendir (`admin-ilan-purchases-client.tsx`): tarih aralığı/şehir/ödeme yöntemi filtresi, toplam ciro + kontör kullanım özeti, CSV export.
- [ ] C8. Sözleşme yönetim ekranı: custom_pages tabanlı `/admin/legal` — kullanım koşulları/KVKK/gizlilik gövde metni düzenleme + `updated_at` versiyon gösterimi + "bu versiyonu kaç kullanıcı onayladı" sayacı (backend: auth consent version alanlarından sorgu).
- [ ] C9. Locale temizliği: yetim dosyalar (`availability.json`, `faqs.json`, `reviews.json`, `services.json`, `user-roles.json`, `mail.json`, `notifications.json`, `bookings.json`) + `dashboard.json` generic-template blokları (coupons, flash_sale, popups, banners, variants, sparepart, newsletter…).
- [ ] C10. Duplikasyon: `src/components/common/` vs `app/(main)/admin/_components/common/` — tek kaynağa indir (app-altındaki kazanır, 56 import zaten onu kullanıyor); site-settings import'larını güncelle.
- [ ] C11. Kozmetik: disputes sidebar ikonunu değiştir (audit ile aynı `MessageSquare`), site-settings `tabs/index.ts` barrel'ına 4 eksik tab'ı ekle, `endpoints/` doğrudan import'larını barrel'a çevir (disputes, categories, site-settings).
- [ ] C12. Seller auth sayfaları kararı: `auth/seller/login|register` erişilebilir hiçbir sayfaya çıkmıyor — kaldır (tek admin rolü kalır).
- [ ] C13. Büyük dosyaları böl: `shared/site-settings.ts` (1850), `admin-audit-client.tsx` (1011), `shared.ts` (895), `site-settings-detail-client.tsx` (746).

## BLOK D — Backend Standart & Kalıntı (⏸ olanlar Opus kararı bekler)

- [ ] D1. ⏸ (Opus 3.1) Modül silme uygulaması: `bookings/`, `booking-messages/`, `ratings/`, `subscription/`, `carrier-agreements/` modül dizinleri + `routes.ts` kayıtları + `mail/service.ts:165-179` booking iade maili + ilgili seed CREATE'leri (Opus'un migrasyon planına göre).
- [ ] D2. Komisyon kalıntıları: `wallet/commission.ts` sil, `carrier-agreements/repository.ts:117-158` `repoGetCarrierCommissionRate`, `bookings/schema.ts:49-50` + `subscription` şemalarındaki commission kolonları (D1 ile birlikte gider).
- [ ] D3. `wallet/controller.ts` katman ihlali: doğrudan `db.select/update/transaction` çağrılarını `repository.ts`'e taşı (`repo*` prefix) — ⏸ modül emekli edilecekse atla.
- [ ] D4. 200 satır kuralı ihlalleri (canlı kalan modüllerde): `audit/repository.ts` (642), `audit/analytics.repository.ts` (498), `siteSettings/service.ts` (441), `storage/cloudinary.ts` (364), `audit/service.ts` (308), `auth/controller.ts` (296), `auth/repository.ts` (226), `siteSettings/helpers/service.ts` (222), `audit/admin.controller.ts` (204) → helpers/fonksiyon gruplarına böl.
- [ ] D5. Public ilan detayında status filtresi: `ilanlar/repository.ts:11-29` — `removed/cancelled` ilanlar 404 dönsün; `sold` ilan detayı "Satıldı" durumuyla dönmeye devam edebilir (rozet için).
- [ ] D6. Bağımlılık hijyeni: backend'de argon2 vs bcryptjs — kullanılmayanı kaldır (seed bcrypt kullanıyor; auth hangi kütüphaneyle hash'liyor kontrol et, tek kütüphanede birleştir). zod sürüm birliği: backend + admin_panel'i v4'e yükselt ya da frontend'i v3'e sabitle (öneri: hepsi v4 — breaking change listesine bak).
- [ ] D7. `scratch/` klasörünü `.gitignore`'a ekle ve git takibinden çıkar (`git rm --cached`).
- [ ] D8. README.md'yi güncelle: monorepo yapısı (backend/frontend/admin_panel), lead satış modeli, lokal kurulum (docker MySQL + seed + 3 uygulama portları). (project.portfolio.json'a DOKUNMA — onu Claude Code günceller.)

## BLOK E — Doğrulama (her bloğun sonunda)

- [ ] E1. `cd backend && bun x tsc -p tsconfig.json --noEmit` temiz.
- [ ] E2. `cd frontend && bun x tsc --noEmit && bun run build` temiz.
- [ ] E3. `cd admin_panel && bun x tsc --noEmit && bun run build` temiz.
- [ ] E4. Backend boot + smoke: `GET /api/health`, `GET /api/ilanlar` (contact alanları yok + `contact_locked:true`), satın alma akışı (hak düşme → reveal), `GET /api/ilanlar/:id/iletisim` auth'suz 401.
- [ ] E5. Grep doğrulamaları: `grep -rn "booking" frontend/src --include="*.tsx" -l` (admin hariç boş olmalı), `grep -rn "kyc" admin_panel/src -il` (boş), `grep -rnE "(JWT_SECRET|COOKIE_SECRET)[^=]{0,40}(\?\?|\|\|)" backend/src` (boş).
