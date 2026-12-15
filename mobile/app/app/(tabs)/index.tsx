import { useCallback, useState } from 'react';
import { Image, Text, View } from 'react-native';
import { useFocusEffect, router } from 'expo-router';
import type { Listing } from '@paketjet/mobile-client';
import { api } from '../../src/api';
import { useColors } from '../../src/theme';
import { Page, Title, Body, Button, State, Card, Input } from '../../src/ui';
import { AddressInput } from '../../src/AddressInput';
import { ListingCard } from '../../src/ListingCard';

export default function Home() {
  const c = useColors(); const [from, setFrom] = useState(''); const [to, setTo] = useState(''); const [date, setDate] = useState('');
  const [list, setList] = useState<Listing[]>([]); const [loading, setLoading] = useState(true); const [error, setError] = useState('');
  const load = useCallback(async () => { setLoading(true); setError(''); try { setList((await api.listings({ limit: 4 })).data); } catch { setError('Güncel ilanlar yüklenemedi.'); } finally { setLoading(false); } }, []);
  useFocusEffect(useCallback(() => { void load(); }, [load]));
  return <Page>
    <View style={{ gap: 18, paddingTop: 14 }}>
      <Text style={{ color: c.foreground, fontSize: 38, lineHeight: 42, fontWeight: '800', letterSpacing: -1.2 }}>Gönderine uygun taşıyıcıyı bul.</Text>
      <Body muted>Güzergâhları keşfet, iletişim bilgilerine eriş ve taşıyıcıyla doğrudan görüş.</Body>
      <Image source={require('../../assets/home/route-landscape.webp')} resizeMode="contain" style={{ width: '100%', height: 210 }} accessibilityLabel="Türkiye güzergâhları" />
    </View>
    <Card><AddressInput label="Nereden" value={from} onChange={setFrom} /><AddressInput label="Nereye" value={to} onChange={setTo} /><Input label="Tarih (YYYY-MM-DD)" value={date} onChangeText={setDate} placeholder="İsteğe bağlı" /><Button title="İlan Ara" onPress={() => router.push({ pathname: '/ilanlar', params: { from, to, date } })} /></Card>
    <View style={{ gap: 10 }}><Title>Nasıl çalışır?</Title><Card><Body>① İlanı bul</Body><Body muted>Planına uygun güzergâhlardaki taşıyıcı ilanlarını keşfet.</Body></Card><Card><Body>② İletişimi aç</Body><Body muted>İletişim erişim bedeli taşıma ücreti değildir.</Body></Card><Card><Body>③ Taşıyıcıyla görüş</Body><Body muted>Taşıma detaylarını doğrudan birlikte netleştirin.</Body></Card></View>
    <Title subtitle="Yayındaki taşıyıcı ilanları">Güncel ilanlar</Title>
    <State loading={loading} error={error} retry={load} empty={!list.length ? 'Henüz güncel ilan yok.' : undefined} />
    {!loading && !error ? list.map(item => <ListingCard key={item.id} listing={item} />) : null}
    <Button title="Tüm ilanları gör" secondary onPress={() => router.push('/ilanlar')} />
    <Button title="Ücretsiz ilan ver" onPress={() => router.push('/ilan/yeni')} />
  </Page>;
}
