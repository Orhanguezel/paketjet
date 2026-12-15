# PaketJet — Öğrenilenler

Yalnız kanıtla doğrulanmış, tekrar kullanılabilir bulgular. Her madde: görev kodu, tarih, kanıt.

## Veritabanı ve migration

- **Seed sonrası `renewal-migrate --apply` ikinci kez uygulamaz; seed kaydı kendisi yazar.**
  (ana-dizin-birlestir, 2026-12-15) `db:seed` 053–078 renewal dosyalarını zaten çalıştırır. Seed bu
  dosyaları `renewal_migrations` tablosuna kaydetmezse CI sırası (seed → migrate) 075'te
  `ER_CANT_DROP_FIELD_OR_KEY: uniq_ilan_purchase` ile düşer. Kanıt: kayıt boşaltılıp
  `bun scripts/renewal-migrate.ts --apply` çalıştırıldığında çıkış 1; seed kaydı yazınca 25/25
  `ALREADY_APPLIED`, çıkış 0. Dosya listesi ve checksum tek kaynakta:
  `backend/src/db/seed/renewal-migrations.ts`. Yeni renewal dosyası eklenirse desen orada güncellenir.

## Test ortamı

- **Backend testleri yalnız `paketjet_test_*` adlı DB'de koşar** (`src/test/setup.ts` korur).
  (ana-dizin-birlestir, 2026-12-15) Yerel 33067 test MySQL'i kapalıysa 3306'daki MySQL'de ayrı bir
  `paketjet_test_<konu>` DB açılıp `DB_ROOT_USER` seed için o kullanıcıya verilir.
- **Mobil çalışma alanı bun 1.4.x ister.** (ana-dizin-birlestir, 2026-12-15) `mobile/bun.lock`
  `lockfileVersion: 2`; `/usr/local/bin/bun` 1.2.15 bu kilidi okuyamaz (`lockfile had changes,
  but lockfile is frozen`). `~/.bun/bin/bun` 1.4.2 ile `bun install --frozen-lockfile && bun run check`
  yeşil. CI zaten 1.4.2 kullanır.
- **Backend testleri de `/usr/local/bin/bun` 1.2.15 ile koşulmaz.** (ana-dizin-birlestir, 2026-12-15)
  1.2.15'te `src/test/partner-api.test.ts` `ERR_HTTP_HEADERS_SENT` sonrası %100 CPU'da döner;
  `bun test src/test/` 27 dk bitmedi. Aynı dosya `~/.bun/bin/bun` 1.4.2 ile döngüye girmez.
  CI 1.3.10 kullanır; yerelde `~/.bun/bin/bun` ile koşulur.
- **Makine yükü yüksekken (load > 10) ilk test dosyası soğuk açılışta zaman aşımına düşebilir.**
  (ana-dizin-birlestir, 2026-12-15) `access-boundaries` ilk testi 55 sn, `google-auth` foto testi
  5 sn sınırını aştı; yük düşünce aynı dosyalar tekrar koşuldu (sonuç commit mesajında).
  Zaman aşımını büyütmek çözüm değildir; önce yük kontrol edilir.

## Yerel servisler

- **`paketjet-lola-operations` (systemd --user, dakikalık timer) ana dizinden çalışmaz.**
  (ana-dizin-birlestir, 2026-12-15) Ana unit `lola-dispatch <ana-dizin>` der ama
  `90-lola-local.conf` drop-in'i `ExecStart`'ı `operation-queue.mjs paketjet` ile değiştirir; o da
  VPS'ten SSH ile okur. Kurulu `~/.local/libexec/paketjet-operations/lola-dispatch`, repodaki
  `backend/scripts/operations-lola-dispatch.sh` ile bayt bayt aynı (cmp).
- **Ana dizinin hangi dalda olduğu hiçbir yerel servisi etkilemiyor.** (ana-dizin-birlestir,
  2026-12-15) `systemctl --user list-units` ve `pm2 list` tarandı: `paketjet-lola-operations.timer`
  dışında ana dizine bağlı aktif servis yok (yukarıdaki madde), o da ana dizinin içeriğini okumuyor.
  Yerel `backend`/`frontend`/`admin_panel` için pm2 kaydı yok (canlı yalnız VPS'te PM2'de).

## kurtarma/ana-dizin-20261215 dalı — tamamen eskimiş, hiçbir şey taşınmadı

- **`kurtarma/ana-dizin-20261215` (tek commit `6832e00`) `is/ana-dizin-birlestir-20261215`'in
  (= bu dal) 7 commit gerisinde kalan bir öncekiydir; tüm 66 dosyası taranıp HEAD ile tek tek
  karşılaştırıldı, gerçekten eksik kod bulunamadı.** (ana-dizin-birlestir, 2026-12-15) kurtarma,
  ana dizinin `codex/renewal-20260909`'un ucunda commitsiz dururken aldığı anlık görüntüdür; bu dal
  o noktadan sonra zaten `codex/renewal-20260909`'u tamamen içerip üstüne 7 temizlik/sertleştirme
  commit'i eklemişti. Kategori kararları:
  - **Kod/config'te HEAD her zaman kazandı** (kurtarma = eski taslak): `backend/src/db/seed/index.ts`
    (kurtarma `ADMIN_EMAIL` için `orhanguzell@gmail.com` fallback'i geri getiriyordu — secret/credential
    fallback yasağına aykırı, HEAD `requireEnv` tutuyor), `backend/scripts/renewal-migrate.ts` +
    `backend/src/db/seed/renewal-migrations.ts` (kurtarma ortak checksum modülünü silip mantığı iki
    yerde tekrarlıyordu; HEAD'in tek-kaynak hali yukarıdaki migration maddesiyle aynı), `backend/.env.example`
    (kurtarma `GOOGLE_ANDROID/IOS_CLIENT_ID` satırlarını siliyordu — mobil Google girişi bunlara muhtaç),
    `backend/src/test/commerce-admin.test.ts` (kurtarma `env.FRONTEND_URL` yerine donuk `localhost:3079`),
    `docs/deploy-env-commands.md` + `admin_panel/README.md` + `backend/README.md` (kurtarma makineye
    özel mutlak yol `/home/orhan/Documents/Projeler/paketjet/...` gömüyordu), `CLAUDE.md` + `README.md`
    (kurtarma pivot öncesi BlaBlaCar/booking modelini anlatan eski metin), `.gitignore` +
    `.github/workflows/quality.yml` (kurtarma HEAD'in sonradan eklediği tsbuildinfo/apk/docu/zip
    ignore'larını ve CI'daki `SETTINGS_ENCRYPTION_KEY`/`ADMIN_EMAIL`'i eksik bırakıyordu — HEAD'siz CI kırılır).
  - **Kök seviyesi tarihli rapor/çeklist dosyaları (`DENETIM-RAPORU.md`, `CEKLIST-OPUS.md`,
    `CEKLIST-CODEX.md`, `CEKLIST-IYILESTIRME-VE-TASARIM.md`, `YEREL-DISK-TEMIZLIGI.md` ve 9 Eylül
    2026 tarihli ~12 dosya) commitlenmedi.** Hepsi kapanmış çalışma kayıtları (en yenisi 9 Eylül
    2026, en eskisi 12 Temmuz 2026); mevcut `CLAUDE.md` böylelerini yerel `docu/`'ya (gitignore)
    koyuyor, repo köküne değil. İçerikleri de artık yanlış: `DENETIM-RAPORU.md`'deki K1-K6/Y1-Y7
    bulgularının çoğu (secret fallback, eski booking/wallet modeli, Shopier öncesi ödeme yarışı)
    sonraki ~90 commit'te (Shopier entegrasyonu, secret fallback kaldırma, booking/wallet silme)
    çözüldü; bunları güncelmiş gibi commitlemek yanlış bilgi yayardı.
  - **İkili dosyalar hiç değerlendirilmedi:** `output/**/*.png`, iki `.apk`, `paketjet-seo-katalog.pdf`,
    `*.tsconfig.tsbuildinfo` — büyük ikili/derleme çıktısı, kural gereği commitlenmez.
  - **Dikkat: `"backend/RUN — Quick Start.md"` başka bir projenin (Kamanilan) kimlik bilgisi benzeri
    satırlarını içeriyordu** (`orhanguzell@gmail.com` / `Admin123!`, `satici@kamanilan.com` /
    `Kamanilan@2026!`, `/var/www/emlak/backend` yolu) — PaketJet ana dizininde proje-karışması
    izlenimi veren bir çalışma notu. Commitlenmedi; proje karışması riski olarak rapor edildi,
    başka bir işlem yapılmadı (sorumluluk dışı).
  - Sonuç: bu dala hiçbir dosya taşınmadı, hiçbir commit eklenmedi (bu madde hariç). `kurtarma/
    ana-dizin-20261215` güvenle silinebilir durumda; silme kararı (yerel + `origin`) bu görevin
    kapsamı dışında bırakıldı.

## Paylaşılan sunucu yükü testleri etkiliyor (doğrulanmış tekrar örneği)

- **`src/test/profile-photo.test.ts`in 2 testi, host yükü ~22-30 (çok kiracılı paylaşılan makine)
  iken, hem tam suite içinde hem tek başına izole çalıştırıldığında aynı şekilde 5000ms test
  zaman aşımına uğruyor** (ana-dizin-birlestir, 2026-12-15); hata her seferinde `getTestApp()`
  soğuk açılışında (`AVV_ERR_PLUGIN_EXEC_TIMEOUT: mysql-auto-*`). Geri kalan 141/143 test yeşil.
  Bu PR/dal hiçbir backend kaynak dosyasını değiştirmedi; aynı kod HEAD = `codex/renewal-20260909`
  + 7 doküman commit'i olduğundan bu, yukarıdaki "yük > 10" maddesinin ek kanıtıdır, kod
  regresyonu değildir. Düşük yükte tekrar doğrulanmadı (host sürekli ~22-30'da kaldı).
