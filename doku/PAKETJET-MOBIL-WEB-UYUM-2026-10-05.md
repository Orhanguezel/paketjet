# PaketJet mobil ve web uyum analizi — 2026-10-05

> Bu belge ilk kopyalama turunun durum fotoğrafıdır. Oturum sonu uygulama ve açık kabul kapıları için [güncel tamamlama raporuna](PAKETJET-MOBIL-TAMAMLAMA-PLANI-VE-CEKLIST-2026-10-05.md) bakın.

## Kaynak ve mevcut ürün

- Mobil kaynak: `/home/orhan/Documents/Projeler/hepsihal/mobile`; Expo SDK 54, React Native 0.81, Router 6, Bun workspace. Nötr `core` HTTP politikası ve SecureStore yardımcısı taşındı. HepsiHal'in ürün/fiyat/ilan sözleşmesi PaketJet'e uygun değildi; `client` ve `app` alan kodu yeniden yazıldı.
- PaketJet web: `frontend/src/app/(public)` ve `frontend/src/app/panel`; API uçları `frontend/src/config/api-endpoints.ts`; gerçek sözleşme `backend/src/modules` router/controller/validation dosyalarıyla çapraz kontrol edildi.
- Canlı ana sayfa 2026-10-05 tarihinde okundu: güzergâh keşfi, ücretsiz taşıyıcı ilanı, iletişim erişimi ve taraflar arası taşıma görüşmesi. `GET /api/ilanlar?limit=1`, `/api/payments/availability` ve `/api/ilan-alma-hakki/paketler` 200 ve beklenen JSON döndürdü. Bunlar yalnız anonim okuma kanıtıdır.

## Web → mobil sözleşme haritası

| Web işlemi | Backend | Mobil durum |
| --- | --- | --- |
| Ana sayfa güncel ilanlar | `GET /api/ilanlar?limit=4` | API bağlı; dört güncel ilan |
| İlan arama, sayfalama | `GET /api/ilanlar` (`from_city`, `to_city`, `date`, `vehicle_type`, `page`) | Filtreler, sayfalama ve `/api/locations/search` adres önerisi bağlı; il alternatifi eksik |
| İlan detay | `GET /api/ilanlar/:id` | API bağlı; metin/rota/tarih; fotoğraf ve üye profil görünümü eksik |
| Giriş / üyelik | `POST /api/auth/token`, `/api/auth/signup` | E-posta/şifre, rol ve yasal onay bağlı; Google ve şifre sıfırlama eksik |
| İlan oluşturma | `POST /api/ilanlar` | Güzergâh, seçili konum nesnesi, tarih, araç, telefon, başlık/açıklama bağlı; fotoğraf eksik |
| İlanlarım | `GET /api/ilanlar/my`, `PUT/PATCH/DELETE /api/ilanlar/:id` | Liste, başlık/açıklama düzenleme, duraklatma ve arşivleme bağlı; tam ilan sihirbazı eksik |
| İletişim erişimi | `GET /api/ilanlar/:id/access`, `POST /api/ilanlar/:id/satin-al` | Kilit/öz sahiplik/erişim hali ve hak kullanımı bağlı; kullanıcı onayı gerekir |
| Kartla iletişim ödemesi | `POST /api/ilanlar/:id/satin-al/odeme` | Shopier URL'si açılır; dönüşte otomatik durum eşleme eksik |
| Satın aldıklarım | `GET /api/satin-aldiklarim` | Liste ve erişilen iletişim bağlı |
| İlan alma hakkı | `GET /api/ilan-alma-hakki` | Bakiye bağlı; paket satın alma ekranı eksik |
| Profil / bildirim | `/api/profiles/me`, `/api/notifications` | Bildirim liste/okundu bağlı; profil düzenleme eksik |

## Önemli model farkları

1. Eski rezervasyon, taşıma onayı ve cüzdan yatırma API'leri `retiredOperation` döndürüyor. Bunları mobil navigasyona taşımadık. Canlı site de taşıma rezervasyonu veya teslim garantisi vaat etmiyor.
2. `PublicIlan` fiyat ve iletişim alanlarını içermez. Mobil ilan kartında fiyat uydurulmaz; iletişim yalnız access yanıtından sonra gösterilir.
3. Taşıyıcı ilanı ücretsiz açar. Kargo değeri ve içerik beyanı ilan açarken değil, göndericinin iletişim erişimi alırken istenir. Mobil form bu sırayı korur.
4. Web şehir/mahalle/adres önerisi `locations` sözleşmesini ve il alternatiflerini kullanır. Mobil öneriler aynı API'den gelir; harita görseli ve tam adreste ilan yoksa il alternatifi henüz yoktur. Sonuç kapsamı bu durumda farklı olabilir.
5. Native giriş yalnız erişim token'ı saklar. Backend `/api/auth/token/refresh` yalnız HttpOnly refresh cookie okur. Native istemci için ayrı, güvenli refresh sözleşmesi kurulmadığı sürece token süresi bitince yeniden giriş gerekir.
6. `app/app.json` önizleme kimliği, `app.config.js` üretim kimliğini env üzerinden fail closed doğrular. Gerçek mağaza kimliği, imza, EAS hesabı ve mağaza metadata'sı belirlenmedi.

## Web ile görsel uyum

Mobil temel renkler webin `frontend/src/app/globals.css` açık ve koyu tema token'larından alındı: zemin, yüzey, metin, mor marka ve aksiyon. Expo `useColorScheme` ile cihaz temasını izler. Tipografi, boşluk ve köşe yarıçapları mobil kontrollere uyarlandı. Web ana sayfasındaki başlık, rota haritası görseli, adres arama sırası ve üç adımlı anlatım mobil ana sayfada kullanıldı. Webin canlı rota animasyonu, detay fotoğrafları ve panel bileşenleri henüz taşınmadı. Piksel düzeyi birebirlik gerçek cihaz karşılaştırması yapılmadan kanıtlanamaz.

## Kabul kapıları ve öncelik

1. **P0 auth:** Mobil refresh endpoint'i, token rotasyonu/iptal, 401 sonrası tek yenileme, gerçek kullanıcı ile Android/iOS oturum devamlılığı.
2. **P0 ödeme:** Shopier dönüşü için güvenli deep link, ödeme durumunu sunucudan okuma, iptal/hata/başarılı dönüşü; gerçek tahsilat açılmadan test sağlayıcısında doğrulama.
3. **P1 keşif:** Webin konum önerisi, köy/mahalle kapsamı, il alternatifi, araç seçici ve tarih seçici; 320/390 px cihaz testleri.
4. **P1 hesap ve ilan:** Tam ilan düzenleme sihirbazı, fotoğraf, profil düzenleme, bildirim sayfalama, şifre sıfırlama, Google giriş ve yasal metinlerin yerel ekranları.
5. **P1 erişilebilirlik ve görünüm:** Android/iOS gerçek cihaz, ekran okuyucu, koyu tema, yükleme/hata/boş durumları, web ekranlarıyla yan yana karşılaştırma.
6. **P2 mağaza:** Kalıcı paket kimliği, ikon/splash, gizlilik politikası, hesap silme sözleşmesi, EAS imza ve mağaza inceleme. Web/JS export veya emülatör sonucu mağaza kabulü değildir.

## Doğrulama kaydı

- `bun run check`: core testleri/provenance, client testi, app config testi ve üç TypeScript denetimi başarılı.
- Expo `export --platform android` ve `export --platform ios` JavaScript paketleri başarıyla üretildi. Bu native APK/IPA kurulumu veya cihaz kabulü değildir.
- Canlı anonim GET yanıtları yukarıda doğrulandı; canlı kullanıcıya giriş, ilan oluşturma, hak harcama ve ödeme başlatma yapılmadı.
- Playwright ile canlı web ana sayfası ve Expo web önizlemesi 390 px'te görsel olarak incelendi. Önizlemede ana sayfa açıldı ve `İlan Ara` liste rotasına geçti. `http://localhost:19006` kökeninden `https://paketjet.com/api` istekleri canlı sunucunun CORS politikası nedeniyle engellendi; bu nedenle yerel web önizlemesinde gerçek ilan verisi görülemedi. Native cihaz ağ davranışı bu tarayıcı sonucuyla doğrulanmış sayılmaz.
- `adb devices` boş döndü; fiziksel cihaz/emülatör, oturumlu hesap ve mağaza kabulü açık. Bunlar olmadan “web ile birebir tamam” denemez.
