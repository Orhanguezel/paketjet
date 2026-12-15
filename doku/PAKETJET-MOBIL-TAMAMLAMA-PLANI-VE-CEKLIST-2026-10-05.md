# PaketJet mobil: web uyumu, uygulama ve kabul raporu

**Tarih:** 5 Ekim 2026  
**Kapsam:** HepsiHal `mobile/` altyapısını PaketJet deposuna taşıma, PaketJet web/API akışına uyarlama ve tek oturumda tamamlanabilen açık işleri kapatma.  
**Durum:** Kaynak ve yerel testler hazır. Üretim dağıtımı, gerçek kullanıcı/ödeme, iOS cihazı ve mağaza incelemesi ayrı kabul gerektirir.

## 1. Karar ve kaynak

PaketJet'te taşıyıcı güzergâh ilanı açar; gönderici ilan arar ve iletişim erişimi edinir. İletişim erişim ücreti taşıma bedeli değildir. Mobil akış mevcut `ilanlar`, `purchases`, `profiles`, `notifications`, `identity`, `storage` ve ödeme API'lerini kullanır. Eski `bookings`/kapasite satışı modelini mobil ürüne taşımadık.

HepsiHal'den taşınabilir Expo `core` yapısı alındı; kaynak commit ve üç dosyanın SHA denetimi `bun run check` içinde doğrulanır. Alan modeli, ekranlar, metinler, tema ve API istemcisi PaketJet'e göre yazıldı. PaketJet `mobile/core`, `mobile/client`, `mobile/app` tek workspace ve lockfile kullanır. Kopyalanmış HepsiHal ürün/fiyat/hesap API'si ve derlenmiş HepsiHal APK'sı yoktur.

## 2. Web ve mobil sözleşme matrisi

| Akış | Web/API kaynağı | Mobil uygulama | Yerel kabul |
| --- | --- | --- | --- |
| Ana sayfa | Güzergâh arama, üç adım ve son ilanlar | Aynı ürün sırası, PaketJet teması | TypeScript, JS export; emülatör görsel kontrolü aşağıda |
| Arama | Tam adres, tarih/araç, il alternatifi | Aynı filtreler, 81 il, boş sonuçta kontrollü genişleme, sayfalama | İstemci testleri |
| İlan detayı | Public alanlar, gizli iletişim, görseller | Fotoğraf, rota, tarih, ilan/erişim durumu | Sahiplik/fotoğraf API testi |
| Oturum | Web cookie, mobil bearer | Ayrı native login/signup/refresh/logout, SecureStore | Auth testleri; gerçek hesap kabulü açık |
| Google | Web Google token doğrulama | Native client ID ile Expo AuthSession ve mobil token değişimi | Mock testleri; gerçek OAuth client yok |
| İlan yönetimi | Oluştur, düzenle, durdur/aç, arşivle | Tam form; doğrudan sahip rotası; 20'lik sunucu sayfalaması | İlan/fotoğraf testleri |
| İlan görseli | `ilan_photos` | Sahip için seçme, yükleme, sıralama, silme | Yerel storage testi; gerçek Cloudinary açık |
| İletişim erişimi | Hak, Shopier ve yetkili havale | Hak/ödeme durumları, sağlayıcı URL'si, güvenli referans | İlgili backend testleri; canlı tahsilat açık |
| Profil ve kimlik | Avatar, kimlik ön/arka yüz | Avatar yükle/kaldır, kimlik kamera/galeri yükle/sil ve inceleme durumu | TypeScript; gerçek hesap/cihaz kabulü açık |
| Bildirim ve hukuk | Bildirimler, KVKK/koşullar/destek | Sayfalama, okundu, web hukuk bağlantıları | İstemci kontrolü |
| Hesap silme | Yeni web dış rota ve panel | Uygulama içi talep, durum/iptal; ortak API | Yerel test 3/3; üretim 078/deploy açık |

### Veri ve güvenlik sınırları

- Native access/refresh token cihazda SecureStore içinde saklanır; web önizlemesi belleği kullanır. Sunucu refresh token'ı hashli, tek kullanımlık ve row lock ile döndürür. 401 sonrası istemci bir kez yeniler.
- Public ilanın iletişim alanları gizli kalır. Mobil istemci yalnız `/ilanlar/:id/access` izin verdiğinde iletişimi gösterir.
- Fotoğraf yükleme sahiplik, 8 fotoğraf sınırı, 5 MB, MIME ve dosya imzası kontrolünden geçer. Sıralama/silme sahiplik gerektirir. İlan cache'i güncellenir.
- Kimlik belgeleri genel görsel URL'si olarak verilmez. Ön/arka yüz API'si oturum ister ve sunucudaki özel dosya deposunu kullanır.
- Ödeme referansı cihazda saklanır; `/payments/:ref` yalnız oturum sahibine sonuç verir. Uygulama öne gelince durum yeniden sorgulanır. Shopier dönüş URL sözleşmesi olmadığı için otomatik sağlayıcı deep link iddia edilmez.
- Hesap silme talebi e-postanın yeniden yazılmasıyla açılır. Yönetici açık ödeme ve ihtilaf engellerini görür; bakiye onayı için işlem notu zorunludur. Anonimleştirme oturumları düşürür, kimlik/avatar/ilan fotoğraflarını temizler; mali ve ihtilaf kayıtları saklama kapsamıyla ayrılır. Dosya temizliği veritabanı commit'inden sonra yapıldığı için başarısız dosya işleri logdan takip edilmelidir.

## 3. Tamamlanan kontrol listesi

### Taşıma, altyapı, güvenlik

- [x] HepsiHal `mobile/` taşınabilir çekirdeği kaynak iziyle kopyalandı; PaketJet workspace ve Expo kimliği kuruldu.
- [x] PaketJet tema, gezinme, arama ve API rotaları yazıldı; HepsiHal alan modeli çıkarıldı.
- [x] Mobil bearer login/signup/refresh/logout; web cookie akışı korunarak eklendi.
- [x] Token hash, rotasyon/replay, aktif kullanıcı ve güvenli cihaz depolaması doğrulandı.
- [x] Google native OAuth kodu, backend audience doğrulaması ve yeni kullanıcı consent akışı eklendi. Gerçek client ID olmadığında düğme gizli.
- [x] Şifre sıfırlama isteği ve kullanıcı varlığı sızdırmayan yanıt bağlandı.

### İlan, fotoğraf ve ödeme

- [x] Tam adres, il alternatifi, tarih/araç filtresi, sonuç sayfalaması ve ilan detayı eklendi.
- [x] İlan oluştur/düzenle, Türkiye saati, iletişim doğrulaması, durdur/aç/arşivle eklendi.
- [x] İlanlarım sunucu sayfalaması ve tek ilan için sahip API'si eklendi.
- [x] Taşıyıcı ilan fotoğrafı yükleme, sıralama ve silme API/ekranı eklendi; izole yerel storage ile test edildi.
- [x] Hak, Shopier, yetkili havale/test havalesi ve kullanıcıya ait ödeme durumu akışları bağlandı.
- [x] Çift dokunma/tekrarlı ödeme başlatmayı engelleyen istemci durumu ve saklanan ödeme referansı eklendi.

### Profil, kimlik, hesap silme

- [x] Profil adı/telefon, avatar yükle/kaldır ve kimlik ön/arka yüz kamera/galeri yükle/sil ekranları eklendi.
- [x] Bildirim liste/sayfalama/okundu ve hukuk/destek bağlantıları eklendi.
- [x] Uygulama içi hesap silme talebi, durum ve iptal ekranı eklendi.
- [x] Dış web sayfası `/hesap-silme`, hesap paneli, yönetici kuyruğu ve 078 migration eklendi.
- [x] Silme yerine getirme işlemi anonimleştirme, oturum iptali, açık ödeme/ihtilaf engelleri, fotoğraf/kimlik/avatar temizliği ve saklama özetiyle test edildi.

## 4. Doğrulama kaydı

| Denetim | Sonuç | Sınır |
| --- | --- | --- |
| `mobile/bun run check` | Core 22, client 8, app config 1 test; TypeScript ve kaynak izi geçti | Native kullanıcı akışı değil |
| Backend mobil auth/Google | Mobil auth ve Google mock testleri geçti; Google 7 test/33 assertion | Gerçek Google hesabı yok |
| İlan/fotoğraf | 1 test/16 assertion geçti: sahiplik, yükle, sıra, sil, sayfalama | Yerel test storage; Cloudinary canlı değil |
| Hesap silme | 3 test/39 assertion geçti; 078 yalnız `paketjet_test_renewal` DB'ye uygulandı | Üretim migration ve yönetici operasyonu yok |
| Backend build | `bun run build` geçti | Üretim dağıtımı değil |
| Web/admin | Frontend ve admin TypeScript geçti (Claude CLI doğrulaması) | Yeni canlı URL'ler henüz dağıtılmadı |
| Android JS/native | Android/iOS JS export önceki kontrolde geçti; Android x86_64 debug APK üretildi ve emülatöre kuruldu. Ana/hesap/giriş/ilanlar açıldı; ilanlar canlı API'den 34 sonuç gösterdi | Gerçek hesap, kamera yüklemesi ve iOS native kabulü yok |
| Web önizleme | Ana/hesap önceki kontrolde; yeni `/hesap-silme` sayfası 390 ve 320 px Playwright'ta açıldı | Yerel favicon istekleri 500 verdi; yeni sayfa davranışı etkilenmedi |

Yerel Android önizleme APK'sı: `output/verification/2026-10-05/paketjet-mobile-preview-x86_64.apk`. SHA-256: `0a0c5cac4c77f1ed937702388b735bd7268e4d5819ae68f14aa796fc3a73d2a6`. Temiz native üretim sonrası birleşik Android manifestinde kamera izni doğrulandı. `output/verification/2026-10-05/` içinde emülatör ve 320/390 px web ekran görüntüleri vardır. Bu `com.paketjet.preview` debug kimliğidir; üretim imzası veya mağaza artifaktı değildir.

## 5. Açık kabul kapıları ve izlenecek sıra

- [ ] **Üretim 078/deploy:** Migration önce, backend ardından frontend/admin dağıtılmalı; gerçek `/hesap-silme`, panel ve yönetici yolu tarayıcıda okunmalı. Bu oturumda canlı DB/üretim yazımı yapılmadı.
- [ ] **Gerçek Android hesap kabulü:** Yetkili test gönderici ve taşıyıcıyla giriş, ilan, fotoğraf, kimlik, hesap silme talebi, ödeme durumu ve çevrimdışı/geri dönüş doğrulanmalı. Emülatörde anonim gezinme yapılabilir; gerçek hesap sağlanmadı.
- [ ] **Google native:** Android/iOS Google Cloud client ID'leri, Android SHA-1, iOS bundle ID, sunucu audience ve consent ekranı yapılandırılıp gerçek cihazda denenmeli.
- [ ] **Ödeme dönüşü:** Shopier ürün/checkout API'sinde uygulamaya dönüş URL'si sözleşmesi doğrulanmadı. Dönüş yokken uygulama öne geldiğinde sahip kontrollü API sorgusu kullanılır.
- [ ] **Mağaza ödeme sınıflaması:** İletişim erişimi ve hak paketlerinin hedef ülke/mağaza kurallarındaki sınıfı teyit edilmeli; gerekiyorsa mağaza içi satın alma veya izinli alternatif ödeme uygulanmalı. Kod bunu hukuken veya mağaza açısından kendiliğinden kanıtlayamaz. [Apple inceleme kuralları](https://developer.apple.com/app-store/review/guidelines/) ve [Google Play ödeme kuralları](https://support.google.com/googleplay/android-developer/answer/9858738).
- [ ] **iOS native:** Linux ortamında Xcode, iOS cihazı ve Apple imzası yok; iOS JS export bir IPA ya da cihaz kabulü değildir.
- [ ] **Mağaza üretimi:** Kalıcı paket/scheme, sürüm, imzalama, EAS/Apple/Google hesapları, gizlilik formu, gerçek ekran görüntüleri ve mağaza incelemesi tamamlanmalı.
- [ ] **Hesap silme operasyonu:** Yönetici kuyruğundaki taleplerin süre/engelleri takip edilmeli; dosya temizliği uyarıları gözden geçirilmeli. Dış web yolu mağaza formlarında canlı dağıtım sonrası kullanılmalı. [Apple hesap silme](https://developer.apple.com/support/offering-account-deletion-in-your-app), [Google Play hesap silme](https://support.google.com/googleplay/android-developer/answer/13327111).

## 6. Sonuç

Kod tarafında geniş web eşleştirmesi, mobil akışlar ve test edilebilen açık işler tamamlandı. Üretim, gerçek kimlik/ödeme ve mağaza kabulü kanıtlanmadan “web ile birebir canlı” veya “mağazaya hazır” denemez. Kullanıcıya ait diğer kirli çalışma ağacı değişiklikleri korunmuştur.

## 7. Son web karşılaştırması ve düzeltme turu

Claude CLI ile salt okunur ikinci denetim yapıldı; bulgular `/tmp/paketjet-claude-parity-result.txt` içinde kaydedildi. Aşağıdaki farklar ayrıca kaynak ve test üzerinden doğrulandı:

- [x] Gönderici üyeliği: `customer` değeri yalnız taşıyıcıya izin veren web kayıt şemasına gönderilmiyor. Gönderici ve taşıyıcı ayrı test edildi.
- [x] Durdurulmuş ilan: `active` doğrudan atanmadı; sahibinin ilanı `pending_approval` durumuna geri göndermesi sağlandı.
- [x] Fotoğraf denetimi: yayındaki ilana fotoğraf eklendiğinde ilan aynı işlemde incelemeye alınır; public detay yayından kalkar. Bu, görsele telefon koyarak ücretli erişimi atlama yolunu kapatır.
- [x] İlan düzenlemede konum: kayıtlı `from_location` ve `to_location` formda korunur, değiştirildiyse yeni seçim açıkça gönderilir.
- [x] Bildirim sayfalaması: `page` parametresi gerçek SQL ofsetine çevrilir; eski `offset` parametresi çalışır.
- [x] İade edilen satın alma: `Satın aldıklarım` yalnız tamamlanmış alımları verir; iade sonrası iletişim görünmez.
- [x] Ayrı kullanım koşulu ve KVKK açık rıza kutuları eklendi; web kayıt ekranıyla aynı kararları ister.
- [x] Hesap silme tamamlandığında eski hesap adresine sonuç e-postası denenir; SMTP hatası yönetici loguna yazılır, silme işlemi geri alınmaz.
- [x] Mobil satın alınanlar ekranı iletişim snapshot'ındaki e-posta ve adresi de gösterir. İlan kapansa bile bu ekrandan erişilebilir.
- [x] İlan detayında webin durum, tam konum, ilçe, planlanan varış, açıklama, yaklaşık harita, üye puanı ve dinamik iletişim erişim fiyatı gösterilir. Hak ekranında bakiye ve hareketler gösterilir.
- [x] Webdeki `Değerlendirmelerim` akışı mobilde uygun alımları, bir kez 1–5 yıldız ve isteğe bağlı yorum gönderimini içerir. Sunucudaki tekillik/yetki kuralı paylaşılır.
- [x] Native cihaz temasını izlemek için Expo `userInterfaceStyle=automatic` ve `expo-system-ui` eklendi.
- [x] Temel sunucu hata kodları kullanıcıya Türkçe mesajlara çevrilir; araç ve ilan durumları okunur etiketlerle gösterilir.

**Görsel sınır:** Web haritası uygulama içinde interaktif bileşen; mobil yaklaşık güzergâhı harita uygulamasında açar. Tarih alanları mobilde hâlâ metin girişidir. Bu iki etkileşim piksel veya kontrol düzeyinde birebir değildir; gerçek cihaz erişilebilirlik incelemesinde ayrıca kabul edilmelidir.

Canlı web ana sayfası Playwright ile 390×844 CSS pikselde yeniden açıldı (`output/verification/2026-10-05/web-live-home-390.png`); native Android ana ekranıyla yan yana incelendi. Başlık, açıklama, Türkiye görseli, rota arama sırası ve mor birincil eylem eşleşir. Webde üst marka/menü şeridi, hareketli güzergâh işaretleri, çerez tercihi ve web formu bulunur; native ekranda sistem durum çubuğu, sabit alt gezinme ve yerel girişler bulunur. Bu nedenle **piksel düzeyinde birebir eşleşme yoktur**; işlev ve marka dili uyumu sağlanmıştır. Tarayıcı çerez bildirimi native uygulamaya taşınmadı, çünkü native uygulama web çerez deposunu kullanmaz.

## 8. Dağıtım kararı ve kapanmamış zorunlu kapılar

**Karar:** `preview` profili, gerçek tahsilat başlatılmayan yetkili dahili QA için kullanılır. Üretim mağaza profili `app.config.js` içinde kasıtlı olarak hata verir. İlan iletişimine erişim ve hak paketleri dijital uygulama hakkıdır; mevcut Shopier/havale yolu mağaza içi dijital satın alma için uygun kabul edilemez. Fiziksel taşıma ücretine ilişkin mağaza istisnası burada doğrudan uygulanmaz çünkü PaketJet'in aldığı bedel taşıma bedeli değildir. [Apple App Review 3.1.1/3.1.3](https://developer.apple.com/app-store/review/guidelines/) ve [Google Play Payments](https://support.google.com/googleplay/android-developer/answer/9858738?hl=en).

- [x] Dahili Android önizleme profili ve otomatik test/build kapısı hazır.
- [x] Kalıcı mağaza kimliği adayı seçildi: `com.paketjet.app`, `paketjet` scheme, `1.0.0`. Mevcut mağaza kayıtlarıyla sahiplik çakışması doğrulanmadan dağıtılmayacak.
- [x] Uyum sağlanmadan yanlışlıkla mağaza derlemesi çıkarılmasını durduran testli yapılandırma engeli eklendi.
- [ ] **Native mağaza ödemesi:** Apple/Google ürünlerinin açılması, StoreKit/Play Billing istemcisi, sunucuda satın alma doğrulaması, hak tesliminin tekillik/iade yönetimi, sandbox gerçek cihaz testi. Bunu mağaza hesapları/ürünleri olmadan kanıtlamak mümkün değil. [Expo satın alma rehberi](https://docs.expo.dev/guides/in-app-purchases/).
- [ ] **Canlı backend/web dağıtımı:** Yeni API, 078 migration, `/hesap-silme`, panel/admin yolu üretimde henüz yok. Dahili APK canlı API'ye bağlıdır; bu API'ler dağıtılmadan oturum ve silme akışları gerçek cihazda tamamlanamaz.
- [ ] **Android/iOS gerçek hesap ve cihaz kabulü:** gönderici/taşıyıcı hesabı, Google OAuth client kimlikleri, kamera, belge, fotoğraf, ödeme sonrası dönüş, hesap silme, zayıf ağ, erişilebilirlik.
- [ ] **Mağaza operasyonu:** imzalı AAB/IPA, EAS ve mağaza hesapları, gizlilik formları, üretim ekran görüntüleri, inceleme ve yayın onayı.

Bu açık kapılar yazılım testinin başarısızlığı gibi kapatılmadı. Canlı tahsilat, kullanıcıya ait veri ve mağaza yayını bu oturumda başlatılmadı.

## 9. Dahili QA yürütme listesi

Bu sıra, yeni backend/web sürümü test ortamına alındıktan sonra iki yetkili test hesabıyla uygulanır. Her adımın sonucu ekran görüntüsü, cihaz modeli/OS, API yanıtı ve saat ile kaydedilir. Gerçek para gönderilmez.

| No | Akış | Kabul koşulu | Durum |
| --- | --- | --- | --- |
| QA-01 | Anonim ana sayfa ve 81 il/mahalle araması | Web ve mobil aynı ilanın başlık, rota, tarih, araç ve durumu gösterir | Cihazda açık |
| QA-02 | Gönderici ve taşıyıcı üyeliği, ayrı hukuk onayları | İki rol de doğru açılır; rıza yoksa kayıt gerçekleşmez | Gerçek hesap açık |
| QA-03 | Oturum yenileme/çıkış | Süre bitince tek refresh, çıkış sonrası korumalı veri açılmaz | Gerçek hesap açık |
| QA-04 | Taşıyıcı ilanı, adres önerisi, saat, özel iletişim | Oluşan ilan incelemede; public iletişim sızmaz | Gerçek hesap açık |
| QA-05 | İlan düzenleme/durdurma/yeniden inceleme | Seçili adres korunur; yeniden açma yönetici incelemesinden geçer | Gerçek hesap açık |
| QA-06 | Canlı ilana fotoğraf ekleme | İlan hemen incelemeye döner; fotoğraf onaylanana dek public görünmez | Yerel API testi geçti; cihaz açık |
| QA-07 | Profil avatarı ve kimlik ön/arka kamera/galeri | Sahiplik, dosya sınırı, silme ve yönetici inceleme durumu doğru | Cihaz açık |
| QA-08 | Bildirimler 20 üzeri, okundu/tümü okundu | İkinci sayfada farklı kayıtlar, çoğaltma yok | Parametre testi geçti; cihaz açık |
| QA-09 | İlan erişimi, hak hareketi ve alınan iletişim | Web ve mobil aynı bakiye/erişim durumunu verir; kapalı ilan snapshot'ı korunur | Gerçek hesap açık |
| QA-10 | Yetkili test havalesi | Sadece `BANK_TRANSFER_TEST_MODE` ve test veritabanında denenir; gerçek tahsilat yok | Test ortamı açık |
| QA-11 | İade ve iptal | İade sonrası iletişim her iki istemciden kalkar, hak/ödeme durumu tutarlı | Yerel API testi geçti; uçtan uca açık |
| QA-11a | Değerlendirme | Yetkili alım bir kez puanlanır; üye puanı iki istemcide görünür | Backend testi geçti; cihaz açık |
| QA-12 | Hesap silme | Uygulama talebi, web dış URL, yönetici kuyruğu, süre ve tamamlama bildirimi çalışır | Migration/dağıtım açık |
| QA-13 | Android/iOS görünüm ve erişilebilirlik | 320/390 px, koyu tema, ekran okuyucu, büyük yazı, yatay taşma/klavye | Fiziksel cihaz açık |
| QA-14 | Mağaza sandbox satın alma | StoreKit/Play Billing ürün, doğrulama, tekillik, iade ve geri yükleme | IAP entegrasyonu açık |

**Not:** `preview` profili ve yerel APK `EXPO_PUBLIC_PAYMENT_MODE=test` ile derlenir; kart ve gerçek havale yeni ödeme başlatamaz. Test havalesi için sunucunun ayrıca test modunda olması gerekir. Bu kontrol mağaza uyumu veya sunucu yetkilendirmesinin yerine geçmez.

## 10. Son otomatik test kaydı

| Kontrol | Sonuç |
| --- | --- |
| Backend tüm testler `bun test src/test/` | 141 geçti, 0 hata, 653 assertion (düzeltmelerden sonra); son e-posta adımı için ayrıca 3 hesap silme testi geçti |
| Mobil `bun run check` | Core 22, istemci 9, uygulama yapılandırması 2 test; TypeScript ve HepsiHal kaynak izi geçti |
| Regresyon seçkisi | Mobil üyelik, fotoğraf incelemesi, bildirim ofseti ve Shopier iade listesi geçti |
| Backend `bun run build` | Geçti |
| Frontend ve admin `tsc --noEmit` | Geçti |
| iOS `expo export --platform ios` | JS/Hermes paketi üretildi; IPA/cihaz sonucu değildir |
| Android dahili QA `assembleRelease` | Metro gerektirmeyen x86_64 APK üretildi; debug anahtarıyla imzalı, mağaza imzası değildir |
| Android emülatör | APK kuruldu; anonim ana ekran, canlı 34 ilan listesi, ilan detayı/üye değerlendirmesi ve açık/koyu tema açıldı; ReactNativeJS/AndroidRuntime hata günlüğü boş |
| Canlı salt okunur yollar | Yeni `/api/auth/mobile/google-config`, `/api/ilanlar/my-page`, `/api/account/deletion-request`, `/hesap-silme` yolları 404: yeni sürüm dağıtılmamış |

Tüm testler yerel/test veritabanında yürütüldü. Eski HepsiHal veya PaketJet üretim veritabanına seed uygulanmadı.

**Son dahili APK:** `output/verification/2026-10-05/paketjet-mobile-internal-qa-x86_64.apk` (SHA-256 `3d668d64745e23a2c0c8ae3308d4e241c326e43ed8c1e85c035544f915ad074f`). Paket `com.paketjet.preview`, sürüm `0.1.0`, Android x86_64, v2 imza doğrulandı. `android-internal-qa-home-final.png`, `android-internal-qa-listings.png`, `android-internal-qa-detail.png` ve `android-internal-qa-dark.png` aynı klasördeki cihaz kanıtlarıdır. Bu çıktı Google Play AAB veya iOS IPA değildir.
