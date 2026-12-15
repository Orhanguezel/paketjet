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
