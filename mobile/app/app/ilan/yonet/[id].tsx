import { useCallback, useState } from 'react';
import { Alert, Image, Platform } from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import { useFocusEffect, useLocalSearchParams, router } from 'expo-router';
import type { Listing, ListingPhoto, Location } from '@paketjet/mobile-client';
import { listingPayload, validateListingForm, type ListingForm } from '@paketjet/mobile-client/listing-form';
import { api } from '../../../src/api';
import { AddressInput } from '../../../src/AddressInput';
import { userError } from '../../../src/errors';
import { listingStatus } from '../../../src/listingLabels';
import { Page, Title, Body, Card, Input, Button, State } from '../../../src/ui';

const vehicles = { car: 'Otomobil', van: 'Kamyonet', truck: 'Kamyon', motorcycle: 'Motosiklet', other: 'Diğer' } as const;
function turkeyTime(value?: string | null) {
  if (!value) return '';
  const time = new Date(value).getTime();
  return Number.isFinite(time) ? new Date(time + 3 * 3600000).toISOString().slice(0, 16) : '';
}
function toForm(row: Listing): ListingForm {
  return {
    from_city: row.from_city, to_city: row.to_city, departure: turkeyTime(row.departure_date), arrival: turkeyTime(row.arrival_date),
    vehicle_type: row.vehicle_type as ListingForm['vehicle_type'], title: row.title || '', description: row.description || '',
    contact_name: row.contact_name || '', contact_phone: row.contact_phone || '', contact_email: row.contact_email || '', contact_address: row.contact_address || '',
  };
}
export default function ManageListing() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const [item, setItem] = useState<Listing | null>(null);
  const [photos, setPhotos] = useState<ListingPhoto[]>([]);
  const [form, setForm] = useState<ListingForm | null>(null);
  const [fromText, setFromText] = useState(''); const [toText, setToText] = useState('');
  const [fromLocation, setFromLocation] = useState<Location | null>(null); const [toLocation, setToLocation] = useState<Location | null>(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const change = <K extends keyof ListingForm>(key: K, value: ListingForm[K]) => setForm(previous => previous ? { ...previous, [key]: value } : previous);
  const load = useCallback(async () => {
    setLoading(true); setError('');
    try { const row = await api.myListing(id); setItem(row); setForm(toForm(row)); setFromLocation(row.from_location || null); setToLocation(row.to_location || null); setFromText(row.from_location?.label || row.from_city); setToText(row.to_location?.label || row.to_city); setPhotos((await api.listingPhotos(row.id)).data); }
    catch { setError('İlan bulunamadı veya yönetim yetkin yok.'); }
    finally { setLoading(false); }
  }, [id]);
  useFocusEffect(useCallback(() => { void load(); }, [load]));
  const run = async (action: () => Promise<unknown>, success: string) => {
    if (busy) return;
    setBusy(true);
    try { await action(); Alert.alert('İşlem tamamlandı', success); await load(); }
    catch (cause) { Alert.alert('İşlem tamamlanamadı', userError(cause)); }
    finally { setBusy(false); }
  };
  function save() {
    if (!item || !form) return;
    const issue = validateListingForm(form);
    if (issue) { Alert.alert('Bilgileri kontrol et', issue); return; }
    void run(() => api.updateListing(item.id, { ...listingPayload(form), from_location: fromLocation, to_location: toLocation }), 'İlan güncellendi ve yeniden incelemeye gönderildi.');
  }
  async function addPhoto() {
    if (!item || busy || photos.length >= 8) return;
    const selection = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], allowsMultipleSelection: false, quality: 0.8 });
    if (selection.canceled || !selection.assets[0]) return;
    const asset = selection.assets[0];
    const mime = asset.mimeType || 'image/jpeg';
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(mime) || asset.fileSize && asset.fileSize > 5 * 1024 * 1024) {
      Alert.alert('Fotoğraf seçilemedi', 'JPEG, PNG veya WebP; en fazla 5 MB seç.'); return;
    }
    setBusy(true);
    try {
      const file = Platform.OS === 'web' ? await fetch(asset.uri).then(response => response.blob()) : { uri: asset.uri, name: asset.fileName || 'ilan-fotografi.jpg', type: mime };
      const photo = await api.uploadListingPhoto(item.id, file);
      setPhotos(previous => [...previous, photo]);
    } catch (cause) { Alert.alert('Fotoğraf yüklenemedi', cause instanceof Error ? cause.message : 'Yeniden dene.'); }
    finally { setBusy(false); }
  }
  async function removePhoto(photoId: string) {
    if (!item || busy) return;
    setBusy(true);
    try { await api.deleteListingPhoto(item.id, photoId); setPhotos(previous => previous.filter(photo => photo.id !== photoId)); }
    catch { Alert.alert('Fotoğraf silinemedi', 'Yeniden dene.'); }
    finally { setBusy(false); }
  }
  async function movePhoto(index: number, direction: -1 | 1) {
    if (!item || busy || index + direction < 0 || index + direction >= photos.length) return;
    const next = [...photos];
    [next[index], next[index + direction]] = [next[index + direction], next[index]];
    setBusy(true);
    try { await api.orderListingPhotos(item.id, next.map(photo => photo.id)); setPhotos(next); }
    catch { Alert.alert('Sıralama kaydedilemedi', 'Yeniden dene.'); }
    finally { setBusy(false); }
  }
  return <Page><State loading={loading} error={error} retry={load} />{!loading && !error && item && form ? <>
    <Title subtitle={`Durum: ${listingStatus(item.status, item.departure_date)}`}>{item.from_city} → {item.to_city}</Title>
    <Card><Body>Güzergâh ve bilgiler</Body>
      <AddressInput label="Nereden" value={fromText} onChange={(value, location) => { setFromText(value); change('from_city', location?.city || value.slice(0, 128)); setFromLocation(location || null); }} />
      <AddressInput label="Nereye" value={toText} onChange={(value, location) => { setToText(value); change('to_city', location?.city || value.slice(0, 128)); setToLocation(location || null); }} />
      <Body muted>Saatler Türkiye saatidir (UTC+3).</Body>
      <Input label="Hareket tarihi ve saati (YYYY-MM-DDTHH:MM)" value={form.departure} onChangeText={value => change('departure', value)} />
      <Input label="Varış tarihi ve saati (isteğe bağlı)" value={form.arrival} onChangeText={value => change('arrival', value)} />
      <Body>Araç tipi: {vehicles[form.vehicle_type]}</Body>
      {(Object.keys(vehicles) as ListingForm['vehicle_type'][]).map(type => <Button key={type} title={vehicles[type]} secondary={form.vehicle_type !== type} onPress={() => change('vehicle_type', type)} />)}
      <Input label="Başlık" value={form.title} onChangeText={value => change('title', value)} maxLength={255} />
      <Input label="Açıklama" value={form.description} onChangeText={value => change('description', value)} maxLength={4000} multiline />
      <Input label="İletişim adı soyadı" value={form.contact_name} onChangeText={value => change('contact_name', value)} maxLength={160} />
      <Input label="İletişim telefonu" value={form.contact_phone} onChangeText={value => change('contact_phone', value)} maxLength={25} keyboardType="phone-pad" />
      <Input label="İletişim e-postası" value={form.contact_email} onChangeText={value => change('contact_email', value)} keyboardType="email-address" autoCapitalize="none" />
      <Input label="İletişim adresi" value={form.contact_address} onChangeText={value => change('contact_address', value)} maxLength={1000} />
      <Button title="Değişiklikleri kaydet" disabled={busy} onPress={save} />
    </Card>
    <Card><Body>İlan fotoğrafları ({photos.length}/8)</Body><Body muted>JPEG, PNG veya WebP; en fazla 5 MB. Fotoğraflar ekleme sırasıyla gösterilir.</Body>
      {photos.map((photo, index) => <Card key={photo.id}><Image source={{ uri: photo.url.startsWith('/') ? `${process.env.EXPO_PUBLIC_SITE_URL}${photo.url}` : photo.url }} accessibilityLabel="İlan fotoğrafı" style={{ width: '100%', height: 180, borderRadius: 10 }} /><Button title="Yukarı taşı" secondary disabled={busy || index === 0} onPress={() => void movePhoto(index, -1)} /><Button title="Aşağı taşı" secondary disabled={busy || index === photos.length - 1} onPress={() => void movePhoto(index, 1)} /><Button title="Fotoğrafı sil" secondary disabled={busy} onPress={() => Alert.alert('Fotoğrafı sil', 'Bu fotoğraf ilandan kaldırılacak.', [{ text: 'Vazgeç', style: 'cancel' }, { text: 'Sil', onPress: () => void removePhoto(photo.id) }])} /></Card>)}
      <Button title="Fotoğraf ekle" secondary disabled={busy || photos.length >= 8} onPress={() => void addPhoto()} />
    </Card>
    {item.status === 'active' && new Date(item.departure_date).getTime() > Date.now() ? <Button title="İlanı durdur" secondary disabled={busy} onPress={() => Alert.alert('İlanı durdur', 'İlan arama sonuçlarından kaldırılacak.', [{ text: 'Vazgeç', style: 'cancel' }, { text: 'Durdur', onPress: () => void run(() => api.updateListingStatus(item.id, 'paused'), 'İlan durduruldu.') }])} /> : null}
    {item.status === 'paused' ? <Button title="İlanı yeniden incelemeye gönder" secondary disabled={busy} onPress={() => void run(() => api.updateListingStatus(item.id, 'pending_approval'), 'İlan incelemeye gönderildi.')} /> : null}
    {!['sold', 'removed', 'completed'].includes(item.status) ? <Button title="İlanı arşivle" secondary disabled={busy} onPress={() => Alert.alert('İlanı arşivle', 'İlan aramada görünmeyecek.', [{ text: 'Vazgeç', style: 'cancel' }, { text: 'Arşivle', onPress: () => void run(async () => { await api.archiveListing(item.id); router.back(); }, 'İlan arşivlendi.') }])} /> : null}
  </> : null}</Page>;
}
