import { useCallback, useState } from 'react';
import { Alert } from 'react-native';
import { router, useFocusEffect } from 'expo-router';
import type { EligibleRating } from '@paketjet/mobile-client';
import { api } from '../src/api';
import { useAuth } from '../src/auth';
import { userError } from '../src/errors';
import { Page, Title, Card, Body, Button, Input, State } from '../src/ui';

export default function MyRatings() {
  const { user } = useAuth();
  const [items, setItems] = useState<EligibleRating[]>([]);
  const [scores, setScores] = useState<Record<string, number>>({});
  const [comments, setComments] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const load = useCallback(async () => {
    if (!user) { setLoading(false); return; }
    setLoading(true); setError('');
    try { setItems((await api.eligibleRatings()).data); }
    catch { setError('Değerlendirmeler yüklenemedi.'); }
    finally { setLoading(false); }
  }, [user]);
  useFocusEffect(useCallback(() => { void load(); }, [load]));
  async function submit(item: EligibleRating) {
    const score = scores[item.purchase_id];
    if (!score || busy) return;
    setBusy(true);
    try { await api.submitRating(item.purchase_id, score, comments[item.purchase_id]?.trim() || ''); await load(); }
    catch (cause) { Alert.alert('Değerlendirme kaydedilemedi', userError(cause)); }
    finally { setBusy(false); }
  }
  return <Page><Title subtitle="İletişim deneyimini 5 yıldız üzerinden değerlendir">Değerlendirmelerim</Title>
    {!user ? <Button title="Giriş yap" onPress={() => router.push('/giris')} /> : <>
      <State loading={loading} error={error} retry={load} empty={!items.length ? 'Henüz değerlendirilebilecek bir işlemin yok.' : undefined} />
      {!loading && !error ? items.map(item => <Card key={item.purchase_id}><Body>{item.title}</Body><Body muted>Karşı taraf: {item.member_name}</Body>
        {item.rated ? <Body muted>Bu işlem için değerlendirmen kaydedildi.</Body> : <>
          <Body>İletişim deneyimini puanla</Body>
          {[1, 2, 3, 4, 5].map(value => <Button key={value} title={`${scores[item.purchase_id] === value ? '★' : '☆'} ${value} / 5`} secondary onPress={() => setScores(previous => ({ ...previous, [item.purchase_id]: value }))} />)}
          <Input label="Yorum (isteğe bağlı)" value={comments[item.purchase_id] || ''} onChangeText={value => setComments(previous => ({ ...previous, [item.purchase_id]: value }))} maxLength={500} multiline />
          <Button title={busy ? 'Kaydediliyor…' : 'Değerlendirmeyi gönder'} disabled={!scores[item.purchase_id] || busy} onPress={() => void submit(item)} />
        </>}
      </Card>) : null}
    </>}
  </Page>;
}
