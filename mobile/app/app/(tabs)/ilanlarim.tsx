import { useCallback, useState } from 'react';
import { useFocusEffect, router } from 'expo-router';
import type { Listing } from '@paketjet/mobile-client';
import { api } from '../../src/api';
import { useAuth } from '../../src/auth';
import { Page, Title, Body, Button, State, Card } from '../../src/ui';
import { listingStatus } from '../../src/listingLabels';

export default function MyListings() {
  const { user } = useAuth();
  const [items, setItems] = useState<Listing[]>([]);
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const load = useCallback(async (nextPage = 1) => {
    if (!user) return;
    setLoading(true); setError('');
    try { const result = await api.myListingsPage(nextPage); setItems(nextPage === 1 ? result.data : previous => [...previous, ...result.data]); setPage(nextPage); setTotal(result.total); }
    catch { setError('İlanların yüklenemedi.'); }
    finally { setLoading(false); }
  }, [user]);
  useFocusEffect(useCallback(() => { void load(); }, [load]));
  return <Page><Title subtitle="Açtığın taşıyıcı güzergâhları">İlanlarım</Title>{!user ? <><Body>İlanlarını görmek için giriş yap.</Body><Button title="Giriş yap" onPress={() => router.push('/giris')} /></> : <>
    <Button title="Yeni ilan ver" onPress={() => router.push('/ilan/yeni')} />
    <State loading={loading && !items.length} error={error} retry={() => void load(page)} empty={!items.length ? 'Henüz ilan açmadın.' : undefined} />
    {items.map(item => <Card key={item.id}><Body>{item.from_city} → {item.to_city}</Body><Body muted>{item.title || 'Taşıyıcı ilanı'} · {listingStatus(item.status, item.departure_date)}</Body><Button title="İlanı yönet" secondary onPress={() => router.push({ pathname: '/ilan/yonet/[id]', params: { id: item.id } })} /></Card>)}
    {items.length < total ? <Button title={loading ? 'Yükleniyor…' : 'Daha fazla göster'} secondary disabled={loading} onPress={() => void load(page + 1)} /> : null}
  </>}</Page>;
}
