import { useCallback, useEffect, useRef, useState } from 'react';
import { AppState, Linking } from 'react-native';
import { router, useFocusEffect, useLocalSearchParams } from 'expo-router';
import type { BankOrder, PaymentStatus } from '@paketjet/mobile-client';
import { api } from '../src/api';
import { useAuth } from '../src/auth';
import { clearPendingPayment, getPendingPayment } from '../src/pendingPayment';
import { Page, Title, Card, Body, Button, State } from '../src/ui';

export default function PaymentResult() {
  const { ref: routeRef } = useLocalSearchParams<{ ref?: string }>();
  const { user } = useAuth(); const [ref, setRef] = useState(''); const [payment, setPayment] = useState<PaymentStatus | null>(null);
  const [bank, setBank] = useState<BankOrder | null>(null); const [reporting, setReporting] = useState(false);
  const [checkoutUrl, setCheckoutUrl] = useState(''); const [loading, setLoading] = useState(true); const [error, setError] = useState('');
  const polls = useRef(0);
  const refresh = useCallback(async (target: string) => {
    if (!target || !user) return null;
    try {
      const result = await api.paymentStatus(target);
      setPayment(result); setError('');
      if (['bank_test', 'bank_transfer'].includes(result.provider)) setBank(await api.bankOrder(target));
      else setBank(null);
      if (['pending', 'initializing'].includes(result.state) && ++polls.current % 6 === 0 && result.provider === 'shopier') {
        await api.checkShopierPayment(target).catch(() => undefined);
      }
      if (['completed', 'failed', 'refunded'].includes(result.state)) await clearPendingPayment().catch(() => {});
      return result.state;
    } catch { setError('Ödeme durumu alınamadı. Tekrar kontrol edebilirsin.'); }
    finally { setLoading(false); }
    return null;
  }, [user]);
  useFocusEffect(useCallback(() => {
    let active = true; let timer: ReturnType<typeof setTimeout>;
    const begin = async () => {
      const pending = await getPendingPayment().catch(() => null);
      if (!active) return;
      const target = routeRef || pending?.ref || '';
      setRef(target); setCheckoutUrl(pending?.ref === target ? pending.checkoutUrl : '');
      if (!target || !user) { setLoading(false); return; }
      const tick = async () => {
        const state = await refresh(target);
        if (active && state && ['pending', 'initializing'].includes(state) && polls.current < 120) timer = setTimeout(tick, 5000);
      };
      void tick();
    };
    void begin();
    return () => { active = false; clearTimeout(timer); };
  }, [routeRef, user, refresh]));
  useEffect(() => { const sub = AppState.addEventListener('change', state => { if (state === 'active' && ref) void refresh(ref); }); return () => sub.remove(); }, [ref, refresh]);
  const done = payment?.state === 'completed';
  const waiting = payment && ['initializing', 'pending'].includes(payment.state);
  const review = payment && ['review', 'refund_pending'].includes(payment.state);
  const failed = payment && ['failed', 'refunded'].includes(payment.state);
  const title = done ? 'İşlemin tamamlandı' : review ? 'Ödemen inceleniyor' : failed ? 'Ödeme tamamlanmadı' : waiting ? 'Ödeme sonucu bekleniyor' : 'Ödeme durumu';
  const report = async () => { if (reporting || !bank || payment?.state !== 'pending' || bank.mode === 'real' && !bank.bank_details) return; setReporting(true); try { await api.reportBankTransfer(ref); await refresh(ref); } catch { setError('Havale bildirimi kaydedilemedi.'); } finally { setReporting(false); } };
  return <Page><Title>{title}</Title>{!user ? <Card><Body>Durumu görmek için giriş yap.</Body><Button title="Giriş yap" onPress={() => router.push('/giris')} /></Card> : !ref ? <Card><Body>Bekleyen ödeme referansı bulunamadı.</Body></Card> : <><State loading={loading} error={error} retry={() => void refresh(ref)} /><Card><Body>İşlem referansı: {ref}</Body>{payment ? <><Body muted>Tutar: {Number(payment.amount).toLocaleString('tr-TR', { style: 'currency', currency: 'TRY' })}</Body><Body>{done ? payment.kind === 'listing' ? 'İletişim bilgilerine ilan üzerinden erişebilirsin.' : 'İlan alma hakların hesabına eklendi.' : review ? 'Bu işlem için yeniden ödeme yapma. Sonuç kontrol ediliyor.' : failed ? 'Bu işlemle erişim veya hak eklenmedi.' : bank?.mode === 'test' ? 'Bu yalnızca test talebidir. Gerçek para gönderme.' : bank ? 'Havale kaydı incelenene kadar erişim açılmaz.' : 'Ödeme sağlayıcısından sonuç bekleniyor. Bu ekranı kapatmak işlemi iptal etmez.'}</Body></> : null}</Card>{bank && !done && !failed ? <Card><Body>{bank.mode === 'test' ? 'TEST İŞLEMİ · Para göndermeyin' : 'Havale bilgileri'}</Body>{bank.mode === 'real' && bank.bank_details ? <><Body>Banka: {bank.bank_details.bank_name}</Body><Body>Alıcı: {bank.bank_details.account_name}</Body><Body>IBAN: {bank.bank_details.iban}</Body><Body>Açıklama: {bank.transfer_description}</Body></> : bank.mode === 'real' ? <Body>Banka bilgileri alınamadı. Para göndermeden destekle görüş.</Body> : null}{bank.expires_at ? <Body muted>Son bildirim: {new Date(bank.expires_at).toLocaleString('tr-TR')}</Body> : null}{payment?.state === 'pending' ? <Button title={reporting ? 'Gönderiliyor…' : bank.mode === 'test' ? 'Test bildirimini gönder' : 'Havaleyi yaptım'} disabled={reporting || bank.mode === 'real' && !bank.bank_details} onPress={() => void report()} /> : null}</Card> : null}{waiting && checkoutUrl ? <Button title="Ödeme sayfasını aç" onPress={() => void Linking.openURL(checkoutUrl)} /> : null}<Button title="Durumu yenile" secondary onPress={() => void refresh(ref)} />{done ? <Button title={payment?.kind === 'listing' ? 'İletişim bilgilerini gör' : 'Haklarımı gör'} onPress={() => payment?.kind === 'listing' && payment.ilan_id ? router.replace({ pathname: '/ilan/[id]', params: { id: payment.ilan_id } }) : router.replace('/hesap')} /> : null}</>}</Page>;
}
