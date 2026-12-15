import { useState } from 'react';
import { Alert } from 'react-native';
import { router } from 'expo-router';
import type { Location } from '@paketjet/mobile-client';
import { listingPayload, validateListingForm, type ListingForm } from '@paketjet/mobile-client/listing-form';
import { api } from '../../src/api';
import { AddressInput } from '../../src/AddressInput';
import { useAuth } from '../../src/auth';
import { Page, Title, Body, Input, Button } from '../../src/ui';

const initial: ListingForm = { from_city: '', to_city: '', departure: '', arrival: '', vehicle_type: 'car', title: '', description: '', contact_name: '', contact_phone: '', contact_email: '', contact_address: '' };
const vehicles = { car: 'Otomobil', van: 'Kamyonet', truck: 'Kamyon', motorcycle: 'Motosiklet', other: 'Diğer' } as const;

export default function NewListing() {
  const { user } = useAuth();
  const [form, setForm] = useState<ListingForm>(initial);
  const [fromText, setFromText] = useState('');
  const [toText, setToText] = useState('');
  const [fromLocation, setFromLocation] = useState<Location | null>(null);
  const [toLocation, setToLocation] = useState<Location | null>(null);
  const [busy, setBusy] = useState(false);
  const change = <K extends keyof ListingForm>(key: K, value: ListingForm[K]) => setForm(previous => ({ ...previous, [key]: value }));
  async function save() {
    if (busy) return;
    const error = validateListingForm(form);
    if (error) { Alert.alert('Bilgileri kontrol et', error); return; }
    setBusy(true);
    try {
      await api.createListing({ ...listingPayload(form), from_location: fromLocation, to_location: toLocation });
      Alert.alert('İlan kaydedildi', 'İlan durumunu İlanlarım ekranından izleyebilirsin.');
      router.replace('/ilanlarim');
    } catch (cause) { Alert.alert('İlan kaydedilemedi', cause instanceof Error ? cause.message : 'Yeniden deneyebilirsin.'); }
    finally { setBusy(false); }
  }
  return <Page><Title subtitle="Taşıyıcı güzergâhını ücretsiz yayınla">İlan ver</Title>{!user ? <><Body>İlan vermek için giriş yap.</Body><Button title="Giriş yap" onPress={() => router.push('/giris')} /></> : <>
    <AddressInput label="Nereden" value={fromText} onChange={(value, location) => { setFromText(value); change('from_city', location?.city || value.slice(0, 128)); setFromLocation(location || null); }} />
    <AddressInput label="Nereye" value={toText} onChange={(value, location) => { setToText(value); change('to_city', location?.city || value.slice(0, 128)); setToLocation(location || null); }} />
    <Body muted>Saatler Türkiye saatidir (UTC+3).</Body>
    <Input label="Hareket tarihi ve saati (YYYY-MM-DDTHH:MM)" value={form.departure} onChangeText={value => change('departure', value)} />
    <Input label="Varış tarihi ve saati (isteğe bağlı)" value={form.arrival} onChangeText={value => change('arrival', value)} />
    <Body>Araç tipi: {vehicles[form.vehicle_type]}</Body>
    {(Object.keys(vehicles) as ListingForm['vehicle_type'][]).map(type => <Button key={type} title={vehicles[type]} secondary={form.vehicle_type !== type} onPress={() => change('vehicle_type', type)} />)}
    <Input label="Başlık (isteğe bağlı)" value={form.title} onChangeText={value => change('title', value)} maxLength={255} />
    <Input label="Açıklama (isteğe bağlı)" value={form.description} onChangeText={value => change('description', value)} maxLength={4000} multiline />
    <Body muted>Telefon ve e-postanı açıklamaya yazma; özel iletişim alanına ekle.</Body>
    <Input label="İletişim adı soyadı" value={form.contact_name} onChangeText={value => change('contact_name', value)} maxLength={160} autoComplete="name" />
    <Input label="İletişim telefonu" value={form.contact_phone} onChangeText={value => change('contact_phone', value)} keyboardType="phone-pad" maxLength={25} />
    <Input label="İletişim e-postası (isteğe bağlı)" value={form.contact_email} onChangeText={value => change('contact_email', value)} keyboardType="email-address" autoCapitalize="none" />
    <Input label="İletişim adresi (isteğe bağlı)" value={form.contact_address} onChangeText={value => change('contact_address', value)} maxLength={1000} />
    <Body muted>İletişim bilgileri erişim satın alınana kadar gizli tutulur.</Body>
    <Button title={busy ? 'Kaydediliyor…' : 'İlanı oluştur'} disabled={busy} onPress={() => void save()} />
  </>}</Page>;
}
