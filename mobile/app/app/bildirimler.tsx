import { useCallback, useState } from 'react';
import { Alert } from 'react-native';
import { useFocusEffect, router } from 'expo-router';
import type { Notice } from '@paketjet/mobile-client';
import { api } from '../src/api';
import { useAuth } from '../src/auth';
import { Page, Title, Card, Body, Button, State } from '../src/ui';

export default function Notices() {
  const { user } = useAuth();
  const [items, setItems] = useState<Notice[]>([]);
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const load = useCallback(async (nextPage = 1) => {
    if (!user) return;
    setLoading(true); setError('');
    try {
      const result = await api.notices(nextPage);
      setItems(nextPage === 1 ? result.data : previous => [...previous, ...result.data]);
      setPage(nextPage); setTotal(result.total);
    } catch { setError('Bildirimler yüklenemedi.'); }
    finally { setLoading(false); }
  }, [user]);
  useFocusEffect(useCallback(() => { void load(); }, [load]));
  async function markOne(id: string) {
    if (busy) return;
    setBusy(true);
    try { await api.markNoticeRead(id); setItems(previous => previous.map(item => item.id === id ? { ...item, is_read: true } : item)); }
    catch { Alert.alert('Hata', 'Bildirim işaretlenemedi.'); }
    finally { setBusy(false); }
  }
  async function markAll() {
    if (busy) return;
    setBusy(true);
    try { await api.markAllNoticesRead(); setItems(previous => previous.map(item => ({ ...item, is_read: true }))); }
    catch { Alert.alert('Hata', 'Bildirimler işaretlenemedi.'); }
    finally { setBusy(false); }
  }
  return <Page><Title>Bildirimler</Title>{!user ? <Button title="Giriş yap" onPress={() => router.push('/giris')} /> : <>
    {items.some(item => !item.is_read) ? <Button title="Tümünü okundu işaretle" secondary disabled={busy} onPress={() => void markAll()} /> : null}
    <State loading={loading && !items.length} error={error} retry={() => void load(page)} empty={!items.length ? 'Henüz bildirim yok.' : undefined} />
    {items.map(item => <Card key={item.id}><Body>{item.title}</Body><Body muted>{item.message}</Body><Body muted>{new Date(item.created_at).toLocaleString('tr-TR')}</Body>{!item.is_read ? <Button title="Okundu işaretle" secondary disabled={busy} onPress={() => void markOne(item.id)} /> : null}</Card>)}
    {items.length < total ? <Button title={loading ? 'Yükleniyor…' : 'Daha fazla göster'} secondary disabled={loading} onPress={() => void load(page + 1)} /> : null}
  </>}</Page>;
}
