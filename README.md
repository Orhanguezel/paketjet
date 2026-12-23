# PaketJet

PaketJet, taşıyıcıların güzergâh ilanı verdiği ve göndericilerin uygun ilanın iletişim bilgilerine erişim satın aldığı ilan pazaryeridir. Taşıma ücreti taraflar arasında belirlenir; platform kargo taşımaz, komisyon almaz ve taşıma bedelini tahsil etmez. Gelir, iletişime erişim satışından (tek ilan veya kontör paketi) gelir.

## Çalışma mantığı

1. Taşıyıcı üye olur, kimlik doğrulaması yapar ve ücretsiz güzergâh ilanı açar. İlanın iletişim bilgisi gizlidir.
2. İlan yönetici onayından geçince listelenir.
3. Gönderici ilanı bulur, Kullanım Koşulları'nı onaylayıp iletişime erişim satın alır (tek ilan ücreti veya kontör).
4. Aynı ilanı birden çok gönderici satın alabilir; ilan satılınca kapanmaz.
5. Yönetim panelinden ilanlar, kullanıcılar, satışlar, hesap silme talepleri, sayfalar ve ayarlar yönetilir.

## Bileşenler

| Bileşen | Dizin | Teknoloji | Varsayılan yerel port |
| --- | --- | --- | --- |
| API | `backend/` | Bun, Fastify 5, Drizzle ORM, MySQL 8, Zod | 8078 |
| Web sitesi | `frontend/` | Next.js 15, React 19, Tailwind CSS 4 | 3000 |
| Yönetim paneli | `admin_panel/` | Next.js 15, RTK Query, Shadcn UI | 3030 |
| Mobil uygulama | `mobile/` | Expo / React Native (Android, iOS) | — |
| Ortak kod | `shared/` | Konum seçici ve harita bileşenleri | — |
| Sunucu ayarı | `nginx/` | Ters vekil (reverse proxy) örnek yapılandırması | — |

Yasal metinler `sozlesme/`, ek teknik belgeler `docs/` ve `doku/` altındadır (ödeme entegrasyonu, havale testi, önbellek, izleme).

## Gereksinimler

- Bun 1.3+ ve Node.js 22 veya 24
- MySQL 8 (canlı) veya uyumlu MariaDB 10.11 (yerelde `backend/docker-compose.yml`)
- İsteğe bağlı: Redis (önbellek), SMTP hesabı (e-posta), Sentry, Cloudinary

## Yerelde çalıştırma

```bash
# 1) Veritabanı
cd backend
cp .env.example .env              # JWT_SECRET, COOKIE_SECRET, SETTINGS_ENCRYPTION_KEY ve parolaları doldurun
docker compose up -d db           # yerel veritabanı (MariaDB 10.11)

# 2) API (boş veritabanı için tek seferlik seed)
bun install --frozen-lockfile
ADMIN_EMAIL=siz@ornek.com ADMIN_PASSWORD='en-az-16-karakter-parola' bun run db:seed
bun run dev                       # http://localhost:8078

# 3) Web sitesi
cd ../frontend
cp .env.example .env.local
bun install --frozen-lockfile && bun run dev     # http://localhost:3000

# 4) Yönetim paneli
cd ../admin_panel
cp .env.production.example .env   # yerel için adresleri localhost yapın
bun install --frozen-lockfile && bun run dev     # http://localhost:3030
```

Seed parolaları en az 16 karakter olmalıdır. Yönetici e-postası kodda gömülü değildir, `ADMIN_EMAIL` ile verilir. `db:seed` veriyi sıfırlar; **canlı veritabanında çalıştırılmaz.**

## Ortam değişkenleri

Gerçek değerler Git'e girmez; her uygulamanın `.env.example` dosyası şablondur, canlı için `.env.production.example` kullanılır.

| Grup | Değişkenler | Not |
| --- | --- | --- |
| Kimlik doğrulama | `JWT_SECRET`, `COOKIE_SECRET` | Zorunlu, en az 32 bayt rastgele (`openssl rand -hex 40`). Boşsa API açılmaz. |
| Ayar şifreleme | `SETTINGS_ENCRYPTION_KEY` | Zorunlu (`openssl rand -hex 32`). DB'deki gizli ayarları şifreler; kaybolursa bu ayarlar okunamaz. |
| Veritabanı | `DB_HOST`, `DB_PORT`, `DB_USER`, `DB_PASSWORD`, `DB_NAME` | Test veritabanı adı `paketjet_test_` ile başlamalıdır. |
| Adresler | `PUBLIC_URL`, `FRONTEND_URL`, `CORS_ORIGIN` | Canlıda `https` alan adlarınız. |
| Dosya depolama | `STORAGE_DRIVER`, `LOCAL_STORAGE_ROOT`, `PRIVATE_STORAGE_ROOT`, `CLOUDINARY_*` | Kimlik belgeleri `PRIVATE_STORAGE_ROOT` altında tutulur; herkese açık sunulmaz. |
| E-posta | `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS` | Parola sıfırlama ve bildirimler için. |
| Ödeme | `PAYMENT_PROVIDER`, `SHOPIER_PAT`, `SHOPIER_WEBHOOK_TOKEN` | Kart sağlayıcısı Shopier. `PAYMENT_PROVIDER=disabled` iken kart ödemesi kapalıdır. Ayrıntı: `doku/SHOPIER-ENTEGRASYON.md`. |
| Google | `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, `GOOGLE_ANDROID_CLIENT_ID`, `GOOGLE_IOS_CLIENT_ID`, `GOOGLE_MAPS_API_KEY` | Google ile giriş ve harita. Kendi Google Cloud projenizde oluşturun. |
| İzleme | `SENTRY_DSN`, `NEXT_PUBLIC_SENTRY_DSN` | İsteğe bağlı. |

## Veritabanı

Şema ve başlangıç verisi `backend/src/db/seed/sql/` altındaki numaralı SQL dosyalarındadır. Şema değişikliği `ALTER TABLE` ile elle değil, ilgili `*_schema.sql` dosyasına ve yeni numaralı bir migration dosyasına yazılır.

Çalışan veritabanını yükseltmek için:

```bash
cd backend
bun scripts/renewal-migrate.ts                         # yalnızca plan gösterir
bun scripts/renewal-migrate.ts --production --apply    # uygular
```

Her migration dosyasının sağlama toplamı `renewal_migrations` tablosunda tutulur; uygulanmış dosya tekrar çalışmaz, değiştirilmiş dosya hata verir. `DROP TABLE`, `DROP DATABASE` ve `TRUNCATE` içeren migration reddedilir. Uygulamadan önce yedek alın: `node scripts/renewal-backup.mjs` (`PAKETJET_BACKUP_DIR` ile hedef dizin; varsayılan `/var/backups/paketjet/scheduled`).

## Test ve derleme

```bash
cd backend      && bun test src/test/ && bun run build
cd frontend     && bun run test && bun run lint && bun run build
cd admin_panel  && bun run test && bun run lint && bun run build
cd mobile       && bun run check
```

Backend testleri veritabanına bağlanır; veritabanı adı `paketjet_test_` ile başlamıyorsa test çalışmaz. Veritabanı istemeyen kontroller `yerel-ci.json` ile her değişiklikte çalışır.

## Canlıya alma

Üç uygulama da derlenip ayrı süreçler olarak çalışır (örnek: PM2). Canlıda API `8070`, web `3070`, yönetim `3071` portunu dinler; Nginx bu portlara yönlendirir (`nginx/nginx.conf`, TLS için Certbot).

1. `backend/.env.production.example`, `frontend/.env.production.example` ve `admin_panel/.env.production.example` dosyalarından üretim env dosyalarını hazırlayın (`docs/deploy-env-commands.md`).
2. Her uygulamada `bun install --frozen-lockfile && bun run build`.
3. Veritabanını yedekleyin, `renewal-migrate.ts --production --apply` ile migration'ları uygulayın.
4. Süreçleri yeni derlemeden başlatın; `GET /api/health` ve ana sayfayı doğrulayın.
5. Geri dönüş için bir önceki sürüm dizinini ve süreç yapılandırmasını saklayın.

Önbellek, izleme ve çalışma kontrol listeleri: `docs/redis-cache-design.md`, `docs/uptime-kuma-checklist.md`, `docs/pd-1-env-checklist.md`.

## Mobil uygulama

`mobile/README.md` kurulum, derleme ve mağaza kimliklerini anlatır. Mağaza yayını için kendi Apple ve Google geliştirici hesaplarınız, uygulama kimlikleri ve imzalama anahtarlarınız gerekir; bunlar bu depoda yoktur.

## Teslim sonrası devralma listesi

Kod bu depodadır; aşağıdaki hesap ve gizli bilgiler depoda **yoktur** ve devralan tarafça kendi adına oluşturulmalı ya da devredilmelidir:

- Alan adı (DNS), TLS sertifikaları ve sunucu erişimi
- Veritabanı parolaları, `JWT_SECRET`, `COOKIE_SECRET`, `SETTINGS_ENCRYPTION_KEY` (yeni, rastgele üretin; eski değerleri kullanmayın)
- Shopier hesabı ve erişim anahtarı, webhook jetonu
- Google Cloud projesi: OAuth istemcileri, Maps anahtarı; Google Tag Manager / Search Console
- SMTP e-posta hesabı, Sentry, Cloudinary (kullanılıyorsa)
- Apple Developer ve Google Play hesapları
- Veritabanı ve yüklenen dosyaların düzenli yedeği

Devir sırasında yönetici hesabını kendi e-postanızla oluşturun ve tüm gizli değerleri değiştirin.

## Lisans ve yasal metinler

Kullanıcı sözleşmesi ve KVKK aydınlatma metni `sozlesme/` altındadır; yayınlamadan önce hukuki danışmanınızla gözden geçirin.
