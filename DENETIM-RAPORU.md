# PaketJet — Kapsamlı Denetim Raporu (2026-07-12)

> Fable 5 ile tam repo taraması: backend + frontend + admin_panel + DB/seed + deploy + "yapıldı" iddiası doğrulaması.
> **İş çeklistleri:** [CEKLIST-OPUS.md](CEKLIST-OPUS.md) (mimari/güvenlik/DB — Claude/Opus) · [CEKLIST-CODEX.md](CEKLIST-CODEX.md) (implementasyon/temizlik — Codex)
> İş modeli referansı: `YAPILACAKLAR.md` §0 — ilan/lead satış pazaryeri, 50 TL / kontör, tek alıcı, payout yok.

---

## Genel Değerlendirme

Çekirdek pivot **başarılı**: iletişim maskeleme (`stripIlanContact`), satın alma race-condition koruması (`FOR UPDATE` + `UNIQUE(ilan_id)`), IDOR'suz reveal endpoint'i, iki checkbox'lı KVKK kaydı, DB'den fiyat okuma — hepsi doğrulandı. YAPILACAKLAR.md'deki 20 kritik iddianın 16'sı tam, 2'si kısmen doğru, hiçbiri boş çıkmadı.

Ana sorun: **eski booking/cüzdan modeli ölmemiş.** Backend'de booking/ödeme/dispute route'ları hâlâ canlı, iki paralel bakiye sistemi var (TL cüzdan + kontör), frontend/admin_panel'de eski model ekranları duruyor. Ayrıca 5 kritik güvenlik bulgusu var.

Type-check durumu: backend ✅ temiz · admin_panel ✅ temiz · frontend ⚠️ eski model test dosyaları hata veriyor (`src/modules/booking/__tests__/`, `src/modules/wallet/__tests__/`).

---

## 🔴 KRİTİK (derhal)

| # | Bulgu | Konum |
|---|-------|-------|
| K1 | **Login sayfasında gerçek kimlik bilgisi**: "Hızlı giriş" butonu `musteri@paketjet.com / Musteri@2026!` (seed'in gerçek varsayılan şifresi) production bundle'da, dev-guard'sız | `frontend/src/app/giris/giris-client.tsx:227` |
| K2 | **Auth'suz public dosya yükleme**: `POST /storage/:bucket/upload`, `sign-put`, `sign-multipart` route'larında `requireAuth` yok; MIME whitelist yok → anonim upload/SSRF/maliyet istismarı | `backend/src/modules/storage/router.ts:13-15` |
| K3 | **Eski TL para yükleme akışı hâlâ açık**: `POST /wallet/deposit/initiate` keyfi tutar (10–50.000 TL) alıp `wallets.balance`'a ekliyor; bu bakiye yeni satın alma akışında kullanılmıyor bile | `backend/src/modules/wallet/controller.ts:100-246,317-326` |
| K4 | **docker-compose secret fallback**: `MYSQL_ROOT_PASSWORD:-rootpass`, `DB_PASSWORD:-app` — workspace "secret fallback yasak" kuralı ihlali | `docker-compose.yml:9-12` |
| K5 | **Seed debug dökümü**: her seed'de `/tmp/seed_debug.sql`'e bcrypt hash'ler + `IYZICO_SECRET_KEY` düz metin yazılıyor; ayrıca env yoksa `admin123`, `Musteri@2026!`, `Tasiyici@2026!` bilinir şifreli hesaplar oluşuyor | `backend/src/db/seed/index.ts:77-97,163` |
| K6 | **/panel ve /admin için sunucu tarafı guard yok**: `proxy.ts` (Next 15.5'te çalışıyor, CSP uygulanıyor ✅) sadece header set ediyor; route koruması tamamen client-side `useEffect` redirect | `frontend/src/proxy.ts` + `panel-shell.tsx:37` |

## 🟠 YÜKSEK (model tutarlılığı + ödeme)

| # | Bulgu | Konum |
|---|-------|-------|
| Y1 | **Eski booking modeli backend'de canlı**: `registerBookings, registerBookingPayments, registerBookingMessages, registerDisputes, registerRatings, registerSubscription, registerCarrierAgreements` hâlâ register ediliyor; booking cüzdandan düşüyor, iade maili atıyor | `backend/src/routes.ts:41-92` |
| Y2 | **İki paralel bakiye sistemi**: `wallets.balance` (TL, decimal) vs `user_credits.balance` (kontör, int) — aynı kavram iki tabloda, tutarsızlık kaçınılmaz | `wallet/schema.ts` vs `purchases/schema.ts` |
| Y3 | **Kart ödemesi yarış durumu**: callback anında ilan başkasına satılmışsa ödeme `failed` işaretleniyor ama tahsilat gerçekleşmiş olabilir → müşteri para verip hiçbir şey alamaz; iade akışı yok | `backend/src/modules/purchases/payment.repository.ts:144-179` |
| Y4 | **İki ayrı admin yüzeyi**: `frontend/src/app/admin/*` (eski model: bookings, cüzdan, booking-KPI raporlar) + ayrı `admin_panel/` uygulaması. Frontend'deki admin bölümü eski modele bağlı ve mükerrer | `frontend/src/app/admin/*` |
| Y5 | **admin_panel eski model kalıntıları**: disputes (escrow diliyle), wallet (payout/withdrawn alanlarıyla), bookings (ölü endpoint+locale), reports (booking KPI'ları) — sidebar'da canlı | `admin_panel/src/app/(main)/admin/(admin)/{disputes,wallet}` |
| Y6 | **admin_panel kırık route'lar**: `/admin/mail` ve `/admin/notifications` dizinlerinde `page.tsx` yok → 404 | `admin_panel/src/app/(main)/admin/(admin)/{mail,notifications}/` |
| Y7 | **llms.txt roller ters**: "Göndericiler ücretsiz ilan açar; taşıyıcılar hak kullanır" — doğrusu tam tersi. AI arama motorlarına yanlış model gidiyor | `frontend/src/app/llms.txt/route.ts:8` |
| Y8 | **Deploy'da admin_panel yok**: docker-compose'da servis tanımsız, nginx'te `admin.paketjet.com` bloğu yok; backend CORS ise bu domaini bekliyor | `docker-compose.yml`, `nginx/nginx.conf` |
| Y9 | **README + project.portfolio.json eski modeli anlatıyor** ("booking", "wallet & payment system", BlaBlaCar booking) | `README.md`, `project.portfolio.json:4,23-31` |
| Y10 | **Iyzico anahtarları boş fallback** (fail-closed değil): prod yanlış konfigürasyonla sessizce açılır | `backend/src/core/env.ts:89-90` |
| Y11 | **admin_panel token'ları localStorage'da** (XSS'e açık; httpOnly cookie değil) | `admin_panel/.../auth-storage.ts:1-2` |
| Y12 | **Eksik admin ekranları**: sözleşme/yasal metin versiyon yönetimi yok (sadece SEO metadata var); ilan `sold` durumu admin'de yönetilemiyor (statü listesinde yok); purchases/kontör gelir raporu yok | `admin_panel` genelinde |

## 🟡 ORTA

| # | Bulgu | Konum |
|---|-------|-------|
| O1 | ALTER'lı seed dosyaları (023/028/037/045/047/050) — "ALTER yasak" kuralına aykırı; CREATE'ler ile Drizzle şeması senkron değil (users: CREATE 17 kolon, Drizzle 19) | `backend/src/db/seed/sql/` |
| O2 | Seed numaralandırma bozuk: `026` atlanmış, `042` iki dosyada mükerrer; 025/027/036 boş `SELECT 1` placeholder | `backend/src/db/seed/sql/` |
| O3 | `.env.example` tutarsız: `PORT=8078` (env.ts default 8083), `STORAGE_DRIVER=local` (default cloudinary), `ALLOW_TEMP_LOGIN=1` + `TEMP_PASSWORD=admin123` örnekte açık, zayıf secret placeholder'ları | `backend/.env.example:12,42-43,62,104-105` |
| O4 | 200 satır kuralını aşan 13 backend dosyası (en büyük: `audit/repository.ts` 642) + admin_panel `site-settings.ts` 1850 satır | rapor gövdesi |
| O5 | `wallet/controller.ts` doğrudan DB sorgusu yapıyor (katman ihlali) | `wallet/controller.ts:50-95,318-437` |
| O6 | `authPlugin` fiilen no-op (hiçbir route `config.auth` kullanmıyor); auth `user/logout` route'ları `preHandler:[requireAuth]` taşımıyor | `plugins/authPlugin.ts:17`, `auth/router.ts:56-67` |
| O7 | Komisyon kalıntıları: `wallet/commission.ts` (no-op ama duruyor), `carrier-agreements` komisyon oranı, bookings/subscription şemalarında commission kolonları | çeşitli |
| O8 | Frontend ölü modüller: `booking`, `wallet`, `rating`, `subscription`, `dashboard` + orphan panel bileşenleri (BookingList, TaleplerTab…) + bayat test dosyaları (tsc hatası veriyor) | `frontend/src/modules/` |
| O9 | `config/routes.ts` ölü anahtarlar (`/takip`, `/ilanlar/yeni`, `dashboard.*`); `api-endpoints.ts` eski model blokları | `frontend/src/config/` |
| O10 | Eski model pazarlama metinleri: anasayfa "Rezervasyonunu onayla", giriş "Anlık kargo takibi", meta açıklamalarda "rezervasyon" | `(public)/page.tsx:80` vb. |
| O11 | nginx: CSP `unsafe-inline/unsafe-eval`, HSTS `preload` yok, rate limit sadece api bloğunda | `nginx/nginx.conf:23,52,82` |
| O12 | zod v4 (frontend) vs v3 (backend+admin) bölünmesi; backend'de hem argon2 hem bcryptjs | package.json'lar |
| O13 | İlan düzenleme sayfası (`/panel/tasiyici/ilanlar/[id]/duzenle`) canlı ama yeni panel navigasyonundan erişilemiyor (tek linki ölü bileşende) | `frontend/src/app/panel/tasiyici/ilanlar/` |
| O14 | admin_panel: iki `common/` klasörü duplikasyonu; dashboard.json'da generic template kalıntısı (coupons, flash_sale…); 8 yetim locale dosyası; seller rolü için erişilebilir sayfa yok | `admin_panel/src/` |
| O15 | Public ilan detayı `sold/removed` ilanları da döndürüyor (iletişim strip'li — sızıntı yok, görünürlük konusu) | `ilanlar/repository.ts:11-29` |

## 🔵 DÜŞÜK

- `sitemap.ts:49-53` hardcoded blog/rota slug'ları — API'den türetilmeli.
- 49 adet `console.error/log` kalıntısı (ör. `panel/ilan-alma-hakki/page.tsx:28`).
- `/admin/cuzdan` (frontend) "İlan Hakkı Arşivi" etiketi altında wallet verisi gösteriyor — yanıltıcı.
- `ilan.schema.ts` kullanılmayan şemalar (`ilanTakipSchema`, eski `ilanCreateSchema`); `ilan.type.ts`'te ölü kg/kapasite + contact_* alanları.
- Hardcoded `|| 'tr'` locale fallback'leri (customPages, categories, support, siteSettings) — siteSettings'ten okunmalı.
- `.env.production.example` MAIL_FROM hâlâ `noreply@paketjet.com` (doğrusu info@paketjet.net).
- `scratch/` git'te takipli — .gitignore'a alınmalı.
- Drizzle küçük index uyumsuzlukları (`wallets_user_id_unique` unique değil; `ilanlar_sold_to_idx` modelde yok).
- admin_panel sidebar'da audit+disputes aynı ikon; site-settings tab barrel eksik.

---

## ✅ Doğrulanan Güçlü Yanlar

- İletişim maskeleme her public path'te + cache öncesi (`ilanlar/helpers/repository.ts:22-32`).
- Reveal endpoint IDOR'suz, `requireAuth` + buyer_id filtreli (`purchases/repository.ts:78-85`).
- Satın alma atomik: transaction + `FOR UPDATE` (ilan + kredi) + `UNIQUE(ilan_id)` backstop.
- Fiyatlar (50 TL + paketler) DB'de (`pricing.listing_credit_price`, `pricing.credit_packages`), admin_panel `/admin/pricing`'den yönetiliyor — hardcode yok.
- Kayıt: iki ayrı checkbox, KVKK default boş, backend `z.literal(true)` + versiyon/onay zamanı kaydı.
- Satın almada `content_declared` + `estimated_value` zorunlu (Zod).
- JWT/COOKIE secret fail-closed; `.env*` git'te takipsiz; webhook imza doğrulamaları (PayTR hash, iyzico server-side retrieve) var.
- KYC gerçekten silinmiş (backend modülleri yok, admin_panel'de 0 grep sonucu).
- Dark mode `data-theme`, token tabanlı renkler, api-client 401→refresh→retry doğru.

## ❓ Açık Kararlar (kullanıcı kararı gerekiyor — YAPILACAKLAR §13)

1. **Ödeme sağlayıcı**: 2026-05-31 oturumunda karar **Iyzico** olarak kaydedilmişti; ancak sonradan koda PayTR callback'leri de eklendi (`purchases/payment.controller.ts`). Karar hâlâ Iyzico ise PayTR kodu kaldırılmalı — teyit gerekiyor.
2. **Canlı eski veri**: VPS'te booking/cüzdan/komisyon verisi varsa migrasyon/arşiv stratejisi.
3. DKIM kaydı (SPF+DMARC var, DKIM yok) — mail sağlayıcısında selector oluşturulmalı.
