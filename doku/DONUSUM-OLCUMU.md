# PaketJet dönüşüm ölçümü

## Kaynak ve tanımlar

- Yönetici genel bakışındaki ilan rakamlarının kaynağı PaketJet veritabanıdır. `is_sample=1` örnekleri dışarıda kalır.
- **İlan başvurusu:** İlk kez kaydedilen gerçek ilan (`ilanlar.created_at`). Düzenleme tekrar sayılmaz; incelemede, süresi dolmuş ve arşivlenmiş ilanlar geçmiş toplamda kalır.
- **Yayına alınan ilan:** `listing_events` içindeki ilk `active` geçişi. Aynı ilanın yeniden onayı ikinci kez sayılmaz.
- **Güncel ilan:** Şu an `active` olan, çıkış tarihi geçmemiş gerçek ilan.
- Son 30 gün penceresi veritabanında UTC zamanına göre hesaplanır. Ödeme/iletişim sayıları yalnızca tamamlanan kayıtları esas alır; Shopier sayfasına yönlendirme ödeme dönüşümü değildir.

## Reklam analitiği

- Yeni ilan API tarafından kaydedildikten sonra, kullanıcının analitik izni varsa GA4'e `listing_submitted` olayı ve `listing_id` gönderilir. Düzenleme, hata ve örnek ilanlar bu olayı üretmez.
- Veritabanı toplamı gerçek işlem sayısıdır. GA4 sayısı çerez reddi, reklam engelleyici ve bağlantı sorunları nedeniyle daha düşük olabilir; iki sayı eşit kabul edilmez.
- Kampanya açılırken reklam URL'lerinde tutarlı `utm_source`, `utm_medium`, `utm_campaign` kullanın. GA4'te `listing_submitted` olayını önemli etkinlik olarak işaretleyip Google Ads'e dönüşüm olarak aktarın. Aynı olayı ayrıca GTM etiketiyle göndermeyin; çift sayılır.
- İlk kampanya öncesi gerçek bir test ilanının API kaydı, yönetici sayacı ve GA4 DebugView olayı birlikte doğrulanmalıdır. Test ilanı yönetici sayacında kalacağı için üretimde deneme yapmadan önce test verisi politikası belirlenmelidir.

Tanitio ile Shopier arasında ayrıca bağlantı, bu ölçüm için gerekli değildir. İleride Tanitio'ya rapor taşınırsa PaketJet'in sunucu kayıtları kaynak olarak kullanılmalıdır.
