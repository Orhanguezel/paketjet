import { useCallback, useState } from 'react';
import { Alert, Linking } from 'react-native';
import { router, useFocusEffect } from 'expo-router';
import type { BankAvailability, CreditPackage, Credits } from '@paketjet/mobile-client';
import { api } from '../src/api';
import { userError } from '../src/errors';
import { allowRealPayment } from '../src/paymentPolicy';
import { useAuth } from '../src/auth';
import { savePendingPayment } from '../src/pendingPayment';
import { Page, Title, Card, Body, Button, State } from '../src/ui';

export default function CreditPackages() {
  const { user } = useAuth(); const [packages, setPackages] = useState<CreditPackage[]>([]); const [credits, setCredits] = useState<Credits | null>(null); const [available, setAvailable] = useState(false); const [bank, setBank] = useState<BankAvailability | null>(null);
  const [accepted, setAccepted] = useState(false); const [loading, setLoading] = useState(true); const [busy, setBusy] = useState(false); const [error, setError] = useState('');
  const load = useCallback(async () => { if (!user) return; setLoading(true); setError(''); try { const [list, balance, payment, bankPolicy] = await Promise.all([api.creditPackages(), api.credits(), api.paymentAvailability(), api.bankAvailability()]); setPackages(list.data); setCredits(balance); setAvailable(allowRealPayment && payment.enabled && payment.provider === 'shopier'); setBank({ ...bankPolicy, enabled: bankPolicy.enabled && (allowRealPayment || bankPolicy.mode === 'test') }); } catch { setError('Hak bilgileri yüklenemedi.'); } finally { setLoading(false); } }, [user]);
  useFocusEffect(useCallback(() => { void load(); }, [load]));
  const purchase = async (key: string) => {
    if (busy || !user || !accepted || !available || !allowRealPayment) return;
    setBusy(true);
    try {
      const payment = await api.buyCreditPackage(key);
      await savePendingPayment({ ref: payment.conversationId, checkoutUrl: payment.redirectUrl, createdAt: Date.now() });
      router.push({ pathname: '/odeme-sonuc', params: { ref: payment.conversationId } });
      await Linking.openURL(payment.redirectUrl);
    } catch (cause) { Alert.alert('Ödeme başlatılamadı', userError(cause)); }
    finally { setBusy(false); }
  };
  const bankPurchase = async (key: string) => {
    if (busy || !user || !accepted || !bank?.enabled) return;
    setBusy(true);
    try { const order = await api.buyCreditsByBank(key); await savePendingPayment({ ref: order.conversationId, checkoutUrl: '', createdAt: Date.now() }); router.push({ pathname: '/odeme-sonuc', params: { ref: order.conversationId } }); }
    catch (cause) { Alert.alert('Havale talebi oluşturulamadı', userError(cause)); }
    finally { setBusy(false); }
  };
  const labels: Record<string, string> = { reveal_spend: 'İletişim açma', package_purchase: 'Hak paketi alımı', admin_grant: 'Yönetici düzeltmesi', refund: 'Hak iadesi', payment_refund: 'Ödeme iadesi · haklar geri alındı' };
  return <Page><Title subtitle="İletişim erişimi için hak paketleri">İlan alma hakkı</Title>{!user ? <Button title="Giriş yap" onPress={() => router.push('/giris')} /> : <><State loading={loading} error={error} retry={load} />{!loading && !error ? <><Card><Body>Kullanılabilir hak: {credits?.balance ?? '—'}</Body><Body muted>Daha önce açtığın iletişim bilgilerine yeniden hak harcamadan ulaşabilirsin.</Body></Card><Body muted>Bu haklar yalnızca taşıyıcı iletişim bilgilerine erişim sağlar; taşıma bedeli değildir.</Body><Button title="Mesafeli satış koşullarını oku" secondary onPress={() => void Linking.openURL(`${process.env.EXPO_PUBLIC_SITE_URL}/mesafeli-satis-sozlesmesi`)} /><Button title={accepted ? '☑ Koşulları kabul ediyorum' : '☐ Koşulları kabul ediyorum'} secondary onPress={() => setAccepted(!accepted)} />{packages.map(pack => <Card key={pack.key}><Body>{pack.credits} ilan alma hakkı</Body><Body>{Number(pack.price).toLocaleString('tr-TR', { style: 'currency', currency: 'TRY' })}</Body>{available ? <Button title="Kartla satın al" disabled={busy || !accepted} onPress={() => Alert.alert('Hak paketi', `${pack.credits} hak için ödeme sayfası açılacak. Devam edilsin mi?`, [{ text: 'Vazgeç', style: 'cancel' }, { text: 'Devam et', onPress: () => void purchase(pack.key) }])} /> : null}{bank?.enabled ? <Button title={bank.mode === 'test' ? 'Test havalesi talebi oluştur' : 'Havale talebi oluştur'} secondary disabled={busy || !accepted} onPress={() => Alert.alert('Hak paketi', bank.mode === 'test' ? 'Yalnız test talebi oluşturulacak. Gerçek para gönderme.' : 'Havale talebi oluşturulacak.', [{ text: 'Vazgeç', style: 'cancel' }, { text: 'Devam et', onPress: () => void bankPurchase(pack.key) }])} /> : null}</Card>)}{!packages.length ? <Body muted>Şu anda sunulan bir paket bulunmuyor.</Body> : null}{!available && !bank?.enabled ? <Body muted>Ödeme şu anda kullanılamıyor.</Body> : null}<Card><Body>Hak hareketleri</Body>{credits?.ledger.length ? credits.ledger.map(entry => <Body key={entry.id}>{labels[entry.reason] || 'Hak hareketi'} · {new Date(entry.created_at).toLocaleString('tr-TR')} · {entry.delta > 0 ? '+' : ''}{entry.delta} hak · Kalan: {entry.balance_after}</Body>) : <Body muted>Henüz hak hareketi yok.</Body>}</Card></> : null}</>}</Page>;
}
