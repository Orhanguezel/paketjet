# CLAUDE.md — PaketJet

Çalışma talimatları. Üst düzey kurallar (otonomi, git/worktree, yama yasağı, secret fallback yasağı, marka kuralı) `Projeler/CLAUDE.md` içindedir; burası PaketJet'e özgü olanı söyler. Bu dosya teslim paketine girmez (`.gitattributes`).

## Ürün

PaketJet bir **ilan/lead satış pazaryeridir** (2026-05-30 pivotu). Taşıyıcı ücretsiz güzergâh ilanı açar, iletişimi gizlidir. Gönderici 50 TL veya 1 kontör ("ilan alma hakkı") ödeyip iletişime erişir. Çok alıcılı: her alıcı ayrı erişir, ilan satılınca kapanmaz; satın almada Kullanım Koşulları onayı zorunlu (`purchase_terms_acceptances`). Komisyon, payout, KYC ve booking akışı YOKTUR. Eski TL cüzdanları arşivdir. Kart sağlayıcısı yalnız **Shopier**; `PAYMENT_PROVIDER=disabled` iken kart kapalı. Partner API v1: `/api/v1/partner/listings` (API anahtarı, `api_keys`), ilanlar `pending_approval` başlar.

Eski BlaBlaCar/booking modeline ait kod ve kontrol listeleri geçersizdir; güncel iş listesi `YAPILACAKLAR.md`, kapanmış çalışma kayıtları yerel `docu/` altındadır (gitignore'da, teslime girmez).

## Harita

```
backend/        Bun, Fastify 5, Drizzle, MySQL 8 — yerel 8078, canlı 8070
frontend/       Next.js 15, React 19, Tailwind 4 — yerel 3000, canlı 3070
admin_panel/    Next.js 15, RTK Query, Shadcn — yerel 3030, canlı 3071
mobile/         Expo / React Native (core, client, app)
shared/         Ortak konum/harita bileşenleri
sozlesme/ doku/ docs/ nginx/   Yasal metinler, teknik belgeler, nginx
docu/           Yerel raporlar (gitignore)
```

Komutlar ve kurulum: `README.md`. Testler: `backend: bun test src/test/`; `frontend: bun run test`; `admin_panel: bun run test` + `bun run build` (tip kontrolü); `mobile: bun run check`. Test DB adı `paketjet_test_` ile başlar.

## Backend kuralları

- Modül: `schema.ts`, `validation.ts` (Zod), `repository.ts` (tüm DB sorguları, `repo*` öneki), `controller.ts` / `admin.controller.ts`, `service.ts` (çoklu repo/transaction), `router.ts` / `admin.routes.ts` (yalnız route kaydı, `const B = '/xxx'`).
- Controller'da DB sorgusu, repository'de HTTP yok. Her handler `try/catch` + `_shared/http.ts` içindeki `handleRouteError`, `getAuthUserId`, `parsePage`, `sendNotFound/Forbidden/Unauthorized`.
- Dosya ≤ 200 satır; tekrar eden yardımcı `_shared/` ve barrel'a girer.
- `app.ts` yalnız plugin kaydı yapar; modül kaydı `routes.ts`'e eklenir. Admin guard (`requireAuth` + `requireAdmin`) `routes.ts`'te bir kez uygulanır, `admin.routes.ts`'te tekrarlanmaz.
- UUID: `randomUUID()`. Decimal: yazarken `String(n)`, okurken `parseFloat`. Varsayılan locale `tr`, sabit `de`/`en` yedek yok.
- Secret'lar `requireEnv`, fallback yok. Seed `ADMIN_EMAIL` ve en az 16 karakterli parolaları ister.
- Şema değişikliği `ALTER TABLE` ile değil: ilgili `*_schema.sql` + yeni numaralı migration (`src/db/seed/sql/0xx_*.sql`). Canlıya `bun scripts/renewal-migrate.ts --production --apply` (checksum günlüğü; DROP/TRUNCATE reddedilir). Önce `node scripts/renewal-backup.mjs`.

## Frontend / admin kuralları

- Renk token sınıfları (`bg-brand`, `text-foreground`), hex yok. Koyu tema `data-theme="dark"` ile. Tailwind v4 `@theme` `globals.css` içinde.
- Modül: `{feature}.schema.ts`, `.service.ts`, `.type.ts`, `.store.ts`. Yeni sayfa → `config/routes.ts`, yeni endpoint → `config/api-endpoints.ts`.
- Görünen marka adı koda gömülmez (`site_settings` / env). Ana marka kuralı üst CLAUDE.md'dedir.

## Canlı ve yayın

- Sunucu: `ssh vps-paketjet` (anahtarlı). Sürümler `/var/www/paketjet-releases/<sha>-<tarih>/` altındadır; her sürümde `REVISION` dosyası bulunur. Kaynak yalnız `git archive` ile gönderilir, elle rsync yok.
- Süreçler PM2: `paketjet-backend` (8070), `paketjet-frontend` (3070), `paketjet-admin` (3071); tanım sürüm dizinindeki `ecosystem.json`, geri dönüş `rollback-ecosystem.json`.
- Yayın sırası: yeni sürüm dizini (git archive) → `.env` dosyalarını önceki sürümden kopyala, bağımlılıklar aynıysa `cp -al node_modules` → sunucuda `bun run build` (üç uygulama) → DB yedeği + migration → `pm2 delete` + `pm2 start ecosystem.json` → `pm2 save` → `/api/health` ve ana sayfa kontrolü. **`pm2 reload` çalışma dizinini değiştirmez; `delete` + `start` şarttır.** Backend açılışı ~40 sn sürer.
- Geri dönüş: önceki sürümün `rollback-ecosystem.json` dosyasıyla aynı `delete` + `start`.
- Canlı sürüm repoyla uyumlu olmalı: yayından sonra `REVISION` ile `git rev-parse` karşılaştırılır. Başkasının onay bekleyen işi varken yayın yapılmaz (paralel oturumlar).

## Checkpoint geçmişi (arşiv)

Durum: `[x]` tamam. CP-1…CP-20 hepsi tamamlandı; ayrıntılar git geçmişinde (`git log -- CLAUDE.md`). Pivot sonrası güncel iş `YAPILACAKLAR.md`'dedir.

### CP-1 — Backend: `ilanlar/` modülü `[x]`

Taşıyıcıların güzergâh/kapasite ilanı açtığı temel modül.

- [x] `ilanlar/schema.ts` — `ilanlar` + `ilan_photos` tabloları
- [x] `ilanlar/validation.ts` — `createIlanSchema`, `updateIlanSchema`, `searchIlansSchema`
- [x] `ilanlar/repository.ts` — CRUD (+ `photo.repository.ts`, `page.repository.ts`)
- [x] `ilanlar/controller.ts` + `router.ts` — public liste/detay, auth CRUD (+ `photo.controller.ts`, `page.controller.ts`)
- [x] `ilanlar/admin.routes.ts` + `admin.controller.ts` — admin liste/durum/silme
- [x] `routes.ts` entegrasyonu (`registerIlanlar`, `registerIlanlarAdmin`)

Not: kapasite düşme/geri yükleme (`repoDeductCapacity`, `repoRestoreCapacity`) booking dönemine aittir; pivot sonrası booking kullanılmaz.

## Teslim

Sahibine yalnız `git archive HEAD` çıktısı verilir (`.git` verilmez: geçmişte kişisel veri var). Pakete girmeyenler `.gitattributes`'tedir. Gizli bilgiler depoda tutulmaz; devralma listesi `README.md` sonundadır.

## Araç rolleri

Claude Code tasarım, inceleme ve kök neden analizi; Codex uygulama ve UI doğrulama (`AGENTS.md`); Copilot cilalama (`.github/copilot-instructions.md`). Aynı dosyada iki araç aynı anda çalışmaz. `project.portfolio.json` yalnız Claude Code tarafından değiştirilir.
