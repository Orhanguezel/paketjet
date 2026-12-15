# CEKLIST-OPUS — Mimari / Güvenlik / DB İşleri (Claude Code)

> **9 Eylül 2026 güncellemesi:** Teknik düzeltme ve tasarım yenilemesinin güncel yürütme listesi [CEKLIST-IYILESTIRME-VE-TASARIM.md](CEKLIST-IYILESTIRME-VE-TASARIM.md). Bu belgedeki eski durum/dağıtım varsayımları güncel raporla doğrulanmadan uygulanmaz; kesin iş modeli `YAPILACAKLAR.md` §0 referansıdır.

> Kaynak: [DENETIM-RAPORU.md](DENETIM-RAPORU.md) (2026-07-12). Bu liste **mimari karar, güvenlik ve DB şeması** gerektiren işler içindir — Claude Code (Opus/Fable) oturumlarında yapılır. Mekanik implementasyon/temizlik işleri [CEKLIST-CODEX.md](CEKLIST-CODEX.md)'te.
> Sıra önemli: Faz 1 bitmeden Faz 2'ye geçme. Her madde bitince `[x]` işaretle + kısa not düş.

---

## FAZ 1 — GÜVENLİK (derhal, deploy edilmeden başka iş yapılmaz)

- [ ] **1.1 Hızlı giriş kaldır** — `frontend/src/app/giris/giris-client.tsx:215-240` "Hızlı giriş" bloğunu tamamen sil (dev-guard'la saklamak yetmez; şifre bundle'a gömülüyor). Admin Panel linki kalabilir ama ayrı değerlendir.
- [ ] **1.2 Canlıdaki şifreleri rotate et** — `musteri@paketjet.com` (Musteri@2026!), `tasiyici` (Tasiyici@2026!) ve admin (`admin123` fallback ile kurulduysa) hesaplarının şifrelerini VPS'te değiştir. Bu hesaplar gerçek kullanıcı görebilir durumda.
- [ ] **1.3 Storage upload auth** — `backend/src/modules/storage/router.ts:13-15` üç route'a `preHandler:[requireAuth]` ekle + MIME/uzantı whitelist (image/png,jpeg,webp,svg? — svg sanitize gerektirir, tercihen hariç) + boyut limiti. Admin-only olması gerekenler için `requireAdmin` değerlendir (ikon/logo yüklemeyi sadece admin yapıyor).
- [ ] **1.4 TL deposit akışını kapat** — `backend/src/modules/wallet/controller.ts` `POST /wallet/deposit/initiate` + callback'lerini route kaydından çıkar. Kontör satın alma yalnızca `purchases` modülünün sabit fiyatlı akışından yapılır. (Karar: wallet modülünün kalan kısmı Faz 3'te emekli edilecek — burada sadece para girişini kapat.)
- [ ] **1.5 docker-compose fallback'leri kaldır** — `docker-compose.yml:9-12` `:-rootpass`, `:-app` vb. sil; değişkenler zorunlu olsun (`${DB_PASSWORD:?required}` sözdizimi fail-closed yapar).
- [ ] **1.6 Seed güvenliği** — `backend/src/db/seed/index.ts`: (a) satır 163 `/tmp/seed_debug.sql` yazımını sil; (b) `ADMIN_PASSWORD`/`CUSTOMER_PASSWORD`/`CARRIER_PASSWORD` fallback'lerini kaldır — prod'da (`NODE_ENV==='production'` veya `ALLOW_DROP` set) env yoksa **throw**; dev'de rastgele üretip konsola yazdırmak kabul edilebilir.
- [ ] **1.7 Sunucu tarafı route guard** — `frontend/src/proxy.ts`'e `/panel/*` ve `/admin/*` için `access_token` cookie yokluğunda `/giris?next=…` redirect'i ekle (Next 15.5 proxy convention'ı çalışıyor — doğrulandı). Not: token doğrulaması değil varlık kontrolü yeterli; asıl doğrulama API'de.
- [ ] **1.8 Iyzico env fail-closed** — `backend/src/core/env.ts:89-90` boş fallback yerine: ödeme sağlayıcı aktifse (site_settings/env) anahtar yoksa boot'ta throw. `requireEnv()` helper'ını env.ts'e ekle ve JWT/COOKIE inline throw'larını da ona geçir.
- [ ] **1.9 Auth route tutarlılığı** — `backend/src/modules/auth/router.ts:56-67` `GET/PUT /auth/user`, `POST /auth/logout` route'larına `preHandler:[requireAuth]` ekle; `plugins/authPlugin.ts` no-op ise kaldır (karar ver: ya config.auth modeline tam geçiş ya silme — öneri: silme, preHandler standardı zaten oturmuş).

## FAZ 2 — ÖDEME BÜTÜNLÜĞÜ (para kaybettiren bug)

- [ ] **2.1 Kart ödemesi yarış durumu tasarımı** — `purchases/payment.repository.ts:144-179`: ödeme başlatılırken ilanı `reserved` durumuna al (TTL'li, ör. 15 dk; `reserved_until` + `reserved_by` kolonu — seed CREATE'e ekle, ALTER değil). Callback'te: rezervasyon sahibiyse tamamla; süresi geçmişse ve ilan satılmışsa **iade** başlat (tek yönlü tahsilatta bile iyzico/PayTR refund API'si tek istisna olarak gerekli) veya tahsilatı kontöre çevir (1 hak yaz). Kararı dokümante et (`docs/` altına kısa ADR).
- [ ] **2.2 Ödeme sağlayıcı kararını netleştir** — 2026-05-31'de karar **Iyzico** kaydedilmişti ama sonradan koda PayTR de eklendi (`purchases/payment.controller.ts:99,185`). Kullanıcıdan teyit al; karar Iyzico ise PayTR callback/config kodunun kaldırılmasını Codex'e devret, YAPILACAKLAR §13.3'ü kapat.
- [ ] **2.3 Tek bakiye kaynağı** — `wallets`/`wallet_transactions` (TL) → `user_credits`/`credit_ledger` (kontör) konsolidasyonunu tasarla: canlıda `wallets.balance > 0` kullanıcı var mı kontrol et (VPS sorgusu), varsa dönüşüm kuralı (TL/50 = hak?) kararlaştır, yoksa wallet modülünü route kaydından çıkar. Migrasyon planını yaz; uygulamayı Codex yapar.

## FAZ 3 — ESKİ MODELİN SÖKÜLMESİ (mimari karar + kapsam belirleme)

- [ ] **3.1 Backend modül emeklilik planı** — `src/routes.ts`'ten çıkarılacaklar: `registerBookings`, `registerBookingPayments`, `registerBookingMessages`, `registerRatings`, `registerSubscription`, `registerCarrierAgreements`; `registerDisputes` KALIR (lead modeline repurpose edilmiş — 047 migration) ama booking_id bağımlılığı sökülür. Canlı veride bookings kaydı var mı önce kontrol et (2.3 ile birlikte). Silme sırası + hangi tabloların DROP edileceği (053_drop_legacy_schema.sql) planını yaz → uygulama Codex.
- [ ] **3.2 Frontend admin bölümü kararı** — `frontend/src/app/admin/*` ile ayrı `admin_panel/` mükerrer. **Öneri: frontend'deki admin tamamen silinir, tek admin yüzeyi `admin_panel` olur** (nginx'te admin.paketjet.com). Kullanıcı onayı gerekmez — YAPILACAKLAR zaten admin_panel'i esas alıyor; ama canlıda frontend /admin kullanılıyorsa geçiş planı yap.
- [ ] **3.3 Seed konsolidasyonu** — "ALTER yasak" kuralına dönüş: 023/028/037/045/047/050 ALTER'larını ilgili CREATE TABLE'lara kat; 025/027/036 boş placeholder'ları ve 049 no-op DROP'ları temizle; 042 çift prefix'i ve atlanan 026'yı yeniden numaralandır; users CREATE'i Drizzle şemasıyla birebir senkronla. Sonunda `bun run db:seed:fresh` ile lokalde sıfırdan kur + type-check + smoke test. (Canlı DB'ye dokunma — canlı için ayrı migrasyon notu.)
- [ ] **3.4 project.portfolio.json güncelle** — lead/kontör satış modeli, güncel feature listesi (bu dosyayı sadece Claude Code değiştirir — CLAUDE.md kuralı).

## FAZ 4 — DEPLOY ALTYAPISI

- [ ] **4.1 admin_panel deploy** — docker-compose'a admin_panel servisi + nginx'e `admin.paketjet.com` server bloğu (SSL, güvenlik başlıkları, rate limit). Backend CORS zaten bekliyor.
- [ ] **4.2 nginx sertleştirme** — HSTS `preload`, frontend bloğuna da `limit_req`, CSP'yi `unsafe-eval`'sız hale getirmeyi dene (Next.js prod'da genelde gerekmez; GTM/Maps için nonce stratejisi not et).
- [ ] **4.3 .env hijyeni** — `backend/.env.example`: PORT 8083'e eşitle, `STORAGE_DRIVER` default'unu netleştir, `ALLOW_TEMP_LOGIN`/`TEMP_PASSWORD` satırlarını örnekten çıkar (ya da yorum satırı + uyarı), secret satırlarını boş bırak; `.env.production.example` MAIL_FROM → `info@paketjet.net`.
- [ ] **4.4 Üretim env finalize** (YAPILACAKLAR §10 kalanı) — VPS'te gerçek SMTP, güçlü JWT_SECRET (`openssl rand -hex 40`), prod CORS_ORIGIN, Maps key billing kontrolü.
- [ ] **4.5 DKIM** — info@paketjet.net için DKIM selector'ı mail sağlayıcısında oluştur + DNS kaydı (SPF/DMARC zaten var).

## FAZ 5 — DENETİM SONRASI

- [ ] **5.1 Codex çeklistini gözden geçir/güncelle** — Faz 2-3 kararları netleşince CEKLIST-CODEX.md'deki kapsamları kesinleştir.
- [ ] **5.2 Doğrulama turu** — Codex temizliği sonrası: 3 uygulamada type-check + build, backend boot, satın alma akışı smoke test (kontör + kart), Antigravity'ye UI doğrulama görevleri.
- [ ] **5.3 YAPILACAKLAR.md senkronu** — kapanan maddeleri işaretle, bu denetimin kalanlarını YAPILACAKLAR'a bağla.
