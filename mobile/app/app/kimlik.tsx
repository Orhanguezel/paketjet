import { useCallback, useState } from 'react';
import { Alert } from 'react-native';
import { router, useFocusEffect } from 'expo-router';
import * as ImagePicker from 'expo-image-picker';
import * as ImageManipulator from 'expo-image-manipulator';
import type { IdentitySide, IdentityState } from '@paketjet/mobile-client';
import { api } from '../src/api';
import { useAuth } from '../src/auth';
import { Page, Title, Card, Body, Button, State } from '../src/ui';

const label = { front: 'ön', back: 'arka' } as const;
const status = { pending: 'İnceleniyor', approved: 'Onaylandı', rejected: 'Reddedildi' } as const;

export default function IdentityScreen() {
  const { user } = useAuth();
  const [documents, setDocuments] = useState<IdentityState>({ front: null, back: null });
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const load = useCallback(async () => {
    if (!user) { setLoading(false); return; }
    setLoading(true); setError('');
    try { setDocuments(await api.identity()); }
    catch { setError('Kimlik durumu yüklenemedi.'); }
    finally { setLoading(false); }
  }, [user]);
  useFocusEffect(useCallback(() => { void load(); }, [load]));

  async function upload(side: IdentitySide, camera: boolean) {
    if (busy) return;
    const options: ImagePicker.ImagePickerOptions = { mediaTypes: ['images'], quality: 0.9 };
    const picked = camera ? await ImagePicker.launchCameraAsync(options) : await ImagePicker.launchImageLibraryAsync(options);
    if (picked.canceled || !picked.assets[0]) return;
    setBusy(true);
    try {
      const image = await ImageManipulator.manipulateAsync(picked.assets[0].uri, [{ resize: { width: 1800 } }], { compress: 0.85, format: ImageManipulator.SaveFormat.JPEG });
      setDocuments(await api.uploadIdentity(side, { uri: image.uri, name: `kimlik-${side}.jpg`, type: 'image/jpeg' }));
      Alert.alert('Kimlik yüklendi', side === 'front' ? 'Şimdi arka yüzü yükle.' : 'İki yüz birlikte incelemeye alındı.');
    } catch { Alert.alert('Kimlik yüklenemedi', 'Mevcut belgen korundu. Fotoğrafı kontrol edip yeniden dene.'); }
    finally { setBusy(false); }
  }

  async function remove(side: IdentitySide) {
    if (busy) return;
    setBusy(true);
    try { setDocuments(await api.deleteIdentity(side)); }
    catch { Alert.alert('Kimlik silinemedi', 'Yeniden dene.'); }
    finally { setBusy(false); }
  }

  return <Page><Title subtitle="Yalnız senin ve doğrulama ekibinin erişebildiği belgeler">Kimlik belgeleri</Title>{!user ? <Button title="Giriş yap" onPress={() => router.push('/giris')} /> : <>
    <State loading={loading} error={error} retry={load} />
    {!loading && !error ? <>
      <Card><Body>Önce ön, sonra arka yüzü düz, net ve tamamı görünür şekilde yükle. İki yüz tamamlanınca başvurun incelenir.</Body></Card>
      {(['front', 'back'] as const).map(side => {
        const doc = documents[side];
        const disabled = busy || (side === 'back' && !documents.front && !documents.back);
        return <Card key={side}><Body>Kimlik {label[side]} yüzü</Body>
          <Body muted>{doc ? status[doc.status] : 'Yüklenmedi'}</Body>
          {doc?.status === 'rejected' && doc.reject_reason ? <Body>{doc.reject_reason}</Body> : null}
          <Button title="Kamerayla çek" secondary disabled={disabled} onPress={() => void upload(side, true)} />
          <Button title={doc ? 'Galeriden değiştir' : 'Galeriden seç'} secondary disabled={disabled} onPress={() => void upload(side, false)} />
          {doc ? <Button title="Bu yüzü sil" secondary disabled={busy} onPress={() => Alert.alert('Kimliği sil', 'Doğrulama yeniden incelemeye düşecek.', [{ text: 'Vazgeç', style: 'cancel' }, { text: 'Sil', style: 'destructive', onPress: () => void remove(side) }])} /> : null}
        </Card>;
      })}
    </> : null}
  </>}</Page>;
}
