/** Silinen / saklanan veri aciklamasi — herkese acik sayfa ve panel ayni metni gosterir. */
export function DeletionPolicy({ slaDays = 30 }: { slaDays?: number }) {
  return (
    <div className="space-y-6 leading-7">
      <div>
        <h2 className="text-xl font-semibold">Nasıl işler?</h2>
        <ol className="mt-3 list-decimal space-y-2 pl-6">
          <li>Hesabına giriş yap ve silme talebini oluştur. Talep hemen kaydedilir; durumunu aynı sayfadan izlersin.</li>
          <li>Talebini <strong>{slaDays} gün</strong> içinde incelemeyi ve engel yoksa sonuçlandırmayı hedefleriz. Beklerken talebini geri alabilirsin.</li>
          <li>Açık bir ödeme işlemin veya sonuçlanmamış bir ihtilafın varsa, önce bunlar kapatılır; kalan ilan alma hakların için destek ekibi seninle iletişime geçer.</li>
          <li>Silme tamamlandığında oturumların kapanır ve hesabına bir daha giriş yapılamaz.</li>
        </ol>
      </div>
      <div>
        <h2 className="text-xl font-semibold">Silinen bilgiler</h2>
        <ul className="mt-3 list-disc space-y-1 pl-6">
          <li>Ad, soyad, telefon ve e-posta adresin (hesap anonim bir kimliğe dönüştürülür)</li>
          <li>Profil bilgilerin ve profil fotoğrafın, kimlik belgesi görselin, bildirimlerin ve API anahtarların</li>
          <li>İlanların yayından kaldırılır; ilanlardaki iletişim bilgileri, açıklamalar ve fotoğraflar silinir</li>
          <li>Destek kayıtlarındaki ad, e-posta, IP ve tarayıcı bilgisi</li>
        </ul>
      </div>
      <div>
        <h2 className="text-xl font-semibold">Saklanması zorunlu kayıtlar</h2>
        <p className="mt-3">
          Vergi ve ticaret mevzuatı ile olası uyuşmazlıklar nedeniyle aşağıdaki kayıtlar silinmez; adına değil, anonim hesap
          kimliğine bağlı olarak yasal saklama süresi boyunca tutulur:
        </p>
        <ul className="mt-3 list-disc space-y-1 pl-6">
          <li>Ödeme, satın alma ve ilan alma hakkı hareketleri</li>
          <li>Kullanım koşulları ve açık rıza onay kayıtları</li>
          <li>İhtilaf, değerlendirme ve rezervasyon mesajı kayıtları, güvenlik amaçlı erişim kayıtları</li>
          <li>Daha önce iletişim bilgisini satın almış kullanıcıların satın alma kayıtlarındaki iletişim bilgisi</li>
        </ul>
      </div>
    </div>
  );
}
