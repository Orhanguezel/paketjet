import { useCallback, useState } from 'react';
import { Alert } from 'react-native';
import { router, useFocusEffect } from 'expo-router';
import type { DeletionRequest } from '@paketjet/mobile-client';
import { api } from '../src/api';
import { userError } from '../src/errors';
import { useAuth } from '../src/auth';
import { Page, Title, Card, Body, Input, Button, State } from '../src/ui';

export default function AccountDeletion() {
  const statusLabels: Record<DeletionRequest['status'], string> = { pending: 'Bekliyor', completed: 'Tamamlandı', rejected: 'Reddedildi', cancelled: 'Geri alındı' };
  const { user } = useAuth();
  const [request, setRequest] = useState<DeletionRequest | null>(null);
  const [days, setDays] = useState<number | null>(null);
  const [email, setEmail] = useState('');
  const [reason, setReason] = useState('');
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const load = useCallback(async () => {
    if (!user) { setLoading(false); return; }
    setLoading(true); setError('');
    try { const result = await api.deletionRequest(); setRequest(result.request); setDays(result.sla_days); }
    catch { setError('Silme talebi durumu yüklenemedi.'); }
    finally { setLoading(false); }
  }, [user]);
  useFocusEffect(useCallback(() => { void load(); }, [load]));
  async function submit() {
    if (!user || busy) return;
    if (email.trim().toLowerCase() !== user.email.toLowerCase()) { Alert.alert('E-posta eşleşmiyor', 'Hesabının e-posta adresini yaz.'); return; }
    Alert.alert('Hesap silme talebi', 'Talebin incelemeye alınacak. Tamamlandığında hesabın ve silinmesi gereken verilerin kaldırılacak; yasal saklama gerektiren işlem kayıtları tutulabilir. Devam edilsin mi?', [
      { text: 'Vazgeç', style: 'cancel' },
      { text: 'Talebi gönder', style: 'destructive', onPress: () => { void (async () => { setBusy(true); try { const result = await api.createDeletionRequest(email.trim(), reason.trim()); setRequest(result.request); setDays(result.sla_days); } catch (cause) { Alert.alert('Talep gönderilemedi', userError(cause)); } finally { setBusy(false); } })(); } },
    ]);
  }
  async function cancel() {
    if (busy) return;
    setBusy(true);
    try { const result = await api.cancelDeletionRequest(); setRequest(result.request); }
    catch { Alert.alert('Talep geri alınamadı', 'Yeniden dene.'); }
    finally { setBusy(false); }
  }
  return <Page><Title subtitle="Hesap ve ilişkili veriler">Hesap silme</Title>{!user ? <Button title="Giriş yap" onPress={() => router.push('/giris')} /> : <>
    <State loading={loading} error={error} retry={load} />
    {!loading && !error ? <>
      <Card><Body>Hesap silme isteğini buradan başlatabilirsin. İnceleme ve sonuç durumunu bu ekrandan izleyebilirsin.</Body>{days !== null ? <Body muted>Hedef işlem süresi: {days} gün.</Body> : null}</Card>
      {request?.status === 'pending' ? <Card><Body>Talebin bekliyor.</Body><Body muted>Son tarih: {new Date(request.due_at).toLocaleDateString('tr-TR')}</Body><Button title="Talebi geri al" secondary disabled={busy} onPress={() => Alert.alert('Talebi geri al', 'Bekleyen silme talebini iptal etmek istiyor musun?', [{ text: 'Vazgeç', style: 'cancel' }, { text: 'Geri al', onPress: () => void cancel() }])} /></Card> : <>
        {request ? <Card><Body>Son talep durumu: {statusLabels[request.status]}</Body>{request.review_note ? <Body muted>{request.review_note}</Body> : null}</Card> : null}
        <Input label="Hesap e-postanı doğrula" value={email} onChangeText={setEmail} keyboardType="email-address" autoCapitalize="none" />
        <Input label="Açıklama (isteğe bağlı)" value={reason} onChangeText={setReason} maxLength={500} multiline />
        <Button title={busy ? 'Gönderiliyor…' : 'Hesap silme talebi gönder'} disabled={busy} onPress={() => void submit()} />
      </>}
    </> : null}
  </>}</Page>;
}
