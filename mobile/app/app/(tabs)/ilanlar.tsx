import { useCallback, useRef, useState } from 'react';
import { Alert, Pressable, Text, View } from 'react-native';
import { router, useFocusEffect, useLocalSearchParams } from 'expo-router';
import type { Listing } from '@paketjet/mobile-client';
import { searchWithAlternatives } from '@paketjet/mobile-client/alternatives';
import { api } from '../../src/api';
import { ListingCard } from '../../src/ListingCard';
import { AddressInput } from '../../src/AddressInput';
import { Page, Title, Input, Button, State, Body, Card } from '../../src/ui';
import { useColors } from '../../src/theme';

type Filters = { from: string; to: string; date: string; vehicle: string };
const vehicleTypes = [ ['', 'Tüm araçlar'], ['car', 'Otomobil'], ['van', 'Kamyonet'], ['truck', 'Kamyon'], ['motorcycle', 'Motosiklet'], ['other', 'Diğer'] ] as const;
export default function Listings() {
  const params = useLocalSearchParams<{ from?: string; to?: string; date?: string }>();
  const c = useColors(); const [from, setFrom] = useState(''); const [to, setTo] = useState(''); const [date, setDate] = useState(''); const [vehicle, setVehicle] = useState('');
  const [items, setItems] = useState<Listing[]>([]); const [total, setTotal] = useState(0); const [page, setPage] = useState(1);
  const [alternativeScope, setAlternativeScope] = useState<string | null>(null); const [loading, setLoading] = useState(true); const [error, setError] = useState('');
  const load = useCallback(async (next = 1, filters: Filters = { from, to, date, vehicle }) => {
    if (filters.date && (!/^\d{4}-\d{2}-\d{2}$/.test(filters.date) || Number.isNaN(new Date(`${filters.date}T12:00:00`).getTime()))) {
      Alert.alert('Tarih', 'Tarihi YYYY-MM-DD biçiminde gir.'); return;
    }
    setLoading(true); setError('');
    try {
      const result = await searchWithAlternatives(api.listings, { from_city: filters.from.trim(), to_city: filters.to.trim(), date: filters.date.trim(), vehicle_type: filters.vehicle || undefined, page: next, limit: 20 });
      setItems(result.data); setTotal(result.total); setPage(next); setAlternativeScope(result.alternativeScope);
    } catch { setError('İlanlar yüklenemedi. Filtrelerin korundu.'); }
    finally { setLoading(false); }
  }, [from, to, date, vehicle]);
  const loadRef = useRef(load); loadRef.current = load;
  useFocusEffect(useCallback(() => {
    if (params.from || params.to || params.date) {
      const next = { from: params.from || '', to: params.to || '', date: params.date || '', vehicle: '' };
      setFrom(next.from); setTo(next.to); setDate(next.date); setVehicle(''); void loadRef.current(1, next);
    } else void loadRef.current();
  }, [params.from, params.to, params.date]));
  return <Page>
    <Title subtitle="Güzergâhına uygun ilanı bul.">Taşıyıcı ilanları</Title>
    <AddressInput label="Nereden" value={from} onChange={setFrom} />
    <AddressInput label="Nereye" value={to} onChange={setTo} />
    <Input label="Tarih (YYYY-MM-DD)" value={date} onChangeText={setDate} placeholder="İsteğe bağlı" />
    <Body muted>Araç tipi</Body>
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>{vehicleTypes.map(([value, label]) => <Pressable key={value} accessibilityRole="button" onPress={() => setVehicle(value)} style={{ borderWidth: 1, borderColor: vehicle === value ? c.brand : c.border, backgroundColor: vehicle === value ? c.accent : c.surface, borderRadius: 24, paddingHorizontal: 14, paddingVertical: 10 }}><Text style={{ color: c.foreground }}>{label}</Text></Pressable>)}</View>
    <Button title="İlan ara" onPress={() => void load(1)} />
    <Button title="Filtreleri temizle" secondary onPress={() => { setFrom(''); setTo(''); setDate(''); setVehicle(''); router.replace('/ilanlar'); void load(1, { from: '', to: '', date: '', vehicle: '' }); }} />
    <State loading={loading} error={error} retry={() => void load(page)} empty={!items.length ? 'Bu aramada aktif ilan bulunamadı.' : undefined} />
    {!loading && !error ? <><Body muted>{total} ilan bulundu</Body>{alternativeScope ? <Card><Body>Aradığın tam adreste ilan bulunamadı. Aynı ildeki alternatifler gösteriliyor.</Body><Body muted>{alternativeScope}</Body></Card> : null}{items.map(item => <ListingCard key={item.id} listing={item} />)}{page > 1 ? <Button title="Önceki" secondary onPress={() => void load(page - 1)} /> : null}{page * 20 < total ? <Button title="Sonraki" secondary onPress={() => void load(page + 1)} /> : null}</> : null}
  </Page>;
}
