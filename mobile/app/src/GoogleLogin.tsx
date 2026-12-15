import { useEffect, useState } from 'react';
import { Alert, Linking, Platform } from 'react-native';
import { router } from 'expo-router';
import * as Google from 'expo-auth-session/providers/google';
import * as WebBrowser from 'expo-web-browser';
import { HttpError } from '@paketjet/mobile-core/transport';
import { api } from './api';
import { useAuth } from './auth';
import { legalUrl } from './legal';
import { Body, Button } from './ui';

WebBrowser.maybeCompleteAuthSession();
const androidId = process.env.EXPO_PUBLIC_GOOGLE_ANDROID_CLIENT_ID;
const iosId = process.env.EXPO_PUBLIC_GOOGLE_IOS_CLIENT_ID;
const webId = process.env.EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID;
const platformId = Platform.OS === 'android' ? androidId : Platform.OS === 'ios' ? iosId : webId;

export function GoogleLogin({ carrier }: { carrier: boolean }) {
  const [enabled, setEnabled] = useState(false);
  useEffect(() => {
    if (!platformId) return;
    let mounted = true;
    void api.mobileGoogleConfig().then(result => {
      if (mounted) setEnabled(Platform.OS === 'android' ? result.android : Platform.OS === 'ios' ? result.ios : false);
    }).catch(() => {});
    return () => { mounted = false; };
  }, []);
  return enabled && platformId ? <GoogleButton carrier={carrier} /> : null;
}

function GoogleButton({ carrier }: { carrier: boolean }) {
  const { loginWithGoogle } = useAuth();
  const [pendingToken, setPendingToken] = useState('');
  const [terms, setTerms] = useState(false); const [kvkk, setKvkk] = useState(false);
  const [busy, setBusy] = useState(false);
  const [request, response, promptAsync] = Google.useAuthRequest({
    androidClientId: androidId, iosClientId: iosId, webClientId: webId,
    scopes: ['openid', 'email', 'profile'], selectAccount: true,
  });
  async function finish(idToken: string, accepted: boolean) {
    if (busy) return;
    setBusy(true);
    try {
      await loginWithGoogle(idToken, accepted, carrier ? 'carrier' : 'customer');
      setPendingToken(''); router.back();
    } catch (cause) {
      if (cause instanceof HttpError && cause.status === 409 && !accepted) setPendingToken(idToken);
      else Alert.alert('Google girişi tamamlanamadı', cause instanceof Error ? cause.message : 'Yeniden dene.');
    } finally { setBusy(false); }
  }
  useEffect(() => {
    if (response?.type !== 'success') return;
    const idToken = response.authentication?.idToken || response.params.id_token;
    if (idToken) void finish(idToken, false);
    else if (!response.params.code) Alert.alert('Google girişi tamamlanamadı', 'Kimlik doğrulama sonucu alınamadı.');
  }, [response]);
  return <>
    <Button title="Google ile devam et" secondary disabled={!request || busy} onPress={() => void promptAsync()} />
    {pendingToken ? <>
      <Body>Yeni Google hesabı için kullanım koşulları ve KVKK onayı gerekli.</Body>
      <Button title="Kullanım koşullarını oku" secondary onPress={() => void Linking.openURL(legalUrl('/kullanim-kosullari'))} />
      <Button title="KVKK metnini oku" secondary onPress={() => void Linking.openURL(legalUrl('/kvkk'))} />
      <Button title={terms ? '☑ Kullanım koşullarını kabul ediyorum' : '☐ Kullanım koşullarını kabul ediyorum'} secondary onPress={() => setTerms(!terms)} />
      <Button title={kvkk ? '☑ KVKK açık rızasını veriyorum' : '☐ KVKK açık rızasını veriyorum'} secondary onPress={() => setKvkk(!kvkk)} />
      <Button title="Google hesabıyla kaydol" disabled={!terms || !kvkk || busy} onPress={() => void finish(pendingToken, true)} />
    </> : null}
  </>;
}
