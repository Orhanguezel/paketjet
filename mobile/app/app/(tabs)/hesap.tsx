import { useCallback, useState } from 'react';
import { useFocusEffect, router } from 'expo-router';
import { Alert, Linking } from 'react-native';
import { api } from '../../src/api';
import { useAuth } from '../../src/auth';
import { legalPages, legalUrl } from '../../src/legal';
import { Page, Title, Card, Body, Button } from '../../src/ui';

export default function Account() {
  const { user, logout } = useAuth();
  const [balance, setBalance] = useState<number | null>(null);
  useFocusEffect(useCallback(() => {
    if (user) void api.credits().then(result => setBalance(result.balance)).catch(() => setBalance(null));
    else setBalance(null);
  }, [user]));
  const open = (path: string) => {
    try { void Linking.openURL(legalUrl(path)); }
    catch { Alert.alert('Bağlantı açılamadı', 'Site adresi yapılandırılmadı.'); }
  };
  return <Page><Title subtitle="Profil ve ilan alma hakkı">Hesabım</Title>{user ? <>
    <Card><Body>{user.full_name || user.email}</Body><Body muted>{user.email}</Body><Body muted>Rol: {user.role === 'carrier' ? 'Taşıyıcı' : 'Gönderici'}</Body></Card>
    <Button title="Profili düzenle" secondary onPress={() => router.push('/profil')} />
    <Card><Body>İlan alma hakkı</Body><Body>{balance === null ? 'Bakiye alınamadı' : `${balance} hak`}</Body></Card>
    <Button title="Hak paketleri" secondary onPress={() => router.push('/hak-paketleri')} />
    <Button title="Bekleyen ödemeyi kontrol et" secondary onPress={() => router.push('/odeme-sonuc')} />
    <Button title="Bildirimler" secondary onPress={() => router.push('/bildirimler')} />
    <Button title="Değerlendirmelerim" secondary onPress={() => router.push('/degerlendirmelerim')} />
    <Button title="İlan ver" onPress={() => router.push('/ilan/yeni')} />
    <Button title="Hesap silme" secondary onPress={() => router.push('/hesap-silme')} />
    <Button title="Çıkış yap" secondary onPress={() => void logout().then(revoked => { if (!revoked) Alert.alert('Oturum', 'Cihazdan çıkış yapıldı; sunucu oturumu iptal edilemedi.'); })} />
  </> : <><Body>Hesabına girerek ilanlarını ve satın aldıklarını yönet.</Body><Button title="Giriş yap / Üye ol" onPress={() => router.push('/giris')} /></>}
    <Card><Body>Yasal bilgiler ve destek</Body>{legalPages.map(item => <Button key={item.path} title={item.title} secondary onPress={() => open(item.path)} />)}</Card>
  </Page>;
}
