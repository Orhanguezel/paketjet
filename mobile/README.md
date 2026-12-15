# PaketJet mobil uygulaması

HepsiHal `mobile/` kaynak ağacı 2026-10-05 tarihinde PaketJet'e taşındı. Taşınabilir `core` yardımcıları kaynak ve SHA provenance ile korundu. HepsiHal'e özgü fiyat, ürün, ilan ve hesap kodları PaketJet API sözleşmesine göre yeniden yazıldı. Derlenmiş Android, Expo çıktıları, bağımlılık klasörleri ve eski uygulama artifaktları kopyalanmadı.

## Çalıştırma

```bash
cd mobile
bun install --frozen-lockfile
bun run check
cd app
cp .env.example .env
bun run start
```

`.env` içinde `EXPO_PUBLIC_API_URL` ve `EXPO_PUBLIC_SITE_URL` HTTPS origin olmalıdır. Üretim kimliği `app.config.js` ile ayrı ayarlanır; önizleme kimliğini mağazaya göndermeyin.

## Kapsam ve kabul

- Ana sayfa, il alternatifi arama, ilan detayı, native oturum yenileme, ilan oluşturma/düzenleme/yönetimi, ilan fotoğrafları, satın aldıklarım, profil/avatar, kimlik ön/arka yüz, bildirimler, hak paketleri, hesap silme talebi ve iletişim erişimi akışı.
- Kart ödemesi Shopier URL'sini cihaz tarayıcısında açar. İşlem referansı güvenli depoda tutulur ve ödeme durumu yalnız oturum sahibine ait API kaydından sorgulanır. Otomatik sağlayıcı deep link dönüşü henüz yoktur.
- Sunucu mobil refresh token'ı hashli ve tek kullanımlık saklar; uygulama token çiftini SecureStore'da tutar. Webin cookie sözleşmesi korunur.
- Sunucu izin veriyorsa havale/test havalesi gösterilir. Test modunda gerçek para gönderilmez.
- Native Google OAuth kodu var; gerçek Google client kimlikleri ve hesap kabulü bekliyor. Hesap silme akışı yerel veritabanında test edildi; üretim migration/deploy yapılmadı. Android x86_64 önizleme APK'sı üretildi; iOS cihazı ve mağaza kabulü bekliyor.

Detaylı sözleşme karşılaştırması, kanıt ve kalan işler için [tamamlama raporu](../doku/PAKETJET-MOBIL-TAMAMLAMA-PLANI-VE-CEKLIST-2026-10-05.md) ve [ilk analiz](../doku/PAKETJET-MOBIL-WEB-UYUM-2026-10-05.md).
