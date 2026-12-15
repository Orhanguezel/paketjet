export const legalPages = [
  { title: 'Kullanım koşulları', path: '/kullanim-kosullari' },
  { title: 'KVKK aydınlatma metni', path: '/kvkk' },
  { title: 'Gizlilik politikası', path: '/gizlilik-politikasi' },
  { title: 'Taşıma kuralları', path: '/tasima-kurallari' },
  { title: 'Mesafeli satış sözleşmesi', path: '/mesafeli-satis-sozlesmesi' },
  { title: 'İptal ve iade koşulları', path: '/iptal-ve-iade-kosullari' },
  { title: 'Destek merkezi', path: '/destek' },
] as const;

export function legalUrl(path: string) {
  const site = process.env.EXPO_PUBLIC_SITE_URL;
  if (!site || !/^https:\/\/[^/]+\/?$/.test(site)) throw new Error('Site bağlantısı yapılandırılmadı.');
  return `${site.replace(/\/$/, '')}${path}`;
}
