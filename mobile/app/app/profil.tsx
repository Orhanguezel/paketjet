import { useCallback, useState } from 'react';
import { Alert, Image } from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import * as ImageManipulator from 'expo-image-manipulator';
import { router, useFocusEffect } from 'expo-router';
import { api } from '../src/api';
import { useAuth } from '../src/auth';
import { Page, Title, Body, Input, Button, State } from '../src/ui';

export default function ProfileScreen() {
  const { user, refreshUser } = useAuth();
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [avatar, setAvatar] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const load = useCallback(async () => {
    if (!user) { setLoading(false); return; }
    setLoading(true); setError('');
    try {
      const profile = await api.profile();
      setName(profile?.full_name || user.full_name || '');
      setPhone(profile?.phone || '');
      setAvatar(profile?.avatar_url || null);
    } catch { setError('Profil yüklenemedi.'); }
    finally { setLoading(false); }
  }, [user]);
  useFocusEffect(useCallback(() => { void load(); }, [load]));
  async function save() {
    if (busy) return;
    if (!name.trim() || name.trim().length > 191 || phone.length > 50) {
      Alert.alert('Bilgileri kontrol et', 'Ad soyad zorunlu; telefon en fazla 50 karakter olabilir.'); return;
    }
    setBusy(true);
    try { await api.updateProfile({ full_name: name.trim(), phone: phone.trim() }); await refreshUser(); Alert.alert('Kaydedildi', 'Profil bilgilerin güncellendi.'); }
    catch (cause) { Alert.alert('Kaydedilemedi', cause instanceof Error ? cause.message : 'Yeniden dene.'); }
    finally { setBusy(false); }
  }
  async function changeAvatar() {
    if (busy) return;
    const result = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], allowsEditing: true, aspect: [1, 1], quality: 0.8 });
    if (result.canceled || !result.assets[0]) return;
    setBusy(true);
    try {
      const image = await ImageManipulator.manipulateAsync(result.assets[0].uri, [{ resize: { width: 1200 } }], { compress: 0.8, format: ImageManipulator.SaveFormat.JPEG });
      const uploaded = await api.uploadAvatar({ uri: image.uri, name: 'profil.jpg', type: 'image/jpeg' });
      if (!uploaded.url) throw new Error('upload_failed');
      await api.updateProfile({ avatar_url: uploaded.url });
      setAvatar(uploaded.url);
      await refreshUser();
    } catch { Alert.alert('Fotoğraf yüklenemedi', 'Mevcut fotoğrafın korundu. Yeniden dene.'); }
    finally { setBusy(false); }
  }
  async function removeAvatar() {
    if (busy) return;
    setBusy(true);
    try { await api.updateProfile({ avatar_url: '' }); setAvatar(null); await refreshUser(); }
    catch { Alert.alert('Fotoğraf kaldırılamadı', 'Yeniden dene.'); }
    finally { setBusy(false); }
  }
  return <Page><Title>Profilim</Title>{!user ? <Button title="Giriş yap" onPress={() => router.push('/giris')} /> : <><State loading={loading} error={error} retry={load} />{!loading && !error ? <><Body muted>{user.email} · {user.role === 'carrier' ? 'Taşıyıcı' : 'Gönderici'}</Body>{avatar ? <Image source={{ uri: avatar }} style={{ width: 112, height: 112, borderRadius: 56 }} /> : null}<Button title={avatar ? 'Fotoğrafı değiştir' : 'Fotoğraf yükle'} secondary disabled={busy} onPress={() => void changeAvatar()} />{avatar ? <Button title="Fotoğrafı kaldır" secondary disabled={busy} onPress={() => void removeAvatar()} /> : null}<Input label="Ad soyad" value={name} onChangeText={setName} autoComplete="name" /><Input label="Telefon" value={phone} onChangeText={setPhone} keyboardType="phone-pad" /><Button title={busy ? 'Kaydediliyor…' : 'Profili kaydet'} disabled={busy} onPress={() => void save()} /><Button title="Kimlik belgeleri" secondary onPress={() => router.push('/kimlik')} /></> : null}</>}</Page>;
}
