import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { AppState, Platform } from 'react-native';
import * as SecureStore from 'expo-secure-store';
import { createSecretStore } from '@paketjet/mobile-core/secret-store';
import { HttpError } from '@paketjet/mobile-core/transport';
import type { MobileTokens, User } from '@paketjet/mobile-client';
import { api, setAccessToken, setRenewSession } from './api';

type Auth = { user: User | null; loading: boolean; login: (email: string, password: string) => Promise<void>; signup: (email: string, password: string, name: string, role: 'customer' | 'carrier') => Promise<void>; loginWithGoogle: (idToken: string, consent: boolean, role: 'customer' | 'carrier') => Promise<void>; refreshUser: () => Promise<void>; logout: () => Promise<boolean> };
type Session = Pick<MobileTokens, 'access_token' | 'refresh_token'>;
const Context = createContext<Auth | null>(null);
const key = 'paketjet.session.v2';
const options = { keychainAccessible: SecureStore.WHEN_UNLOCKED_THIS_DEVICE_ONLY };
const secure = {
  available: () => SecureStore.isAvailableAsync(),
  get: (name: string) => SecureStore.getItemAsync(name, options),
  set: (name: string, value: string) => SecureStore.setItemAsync(name, value, options),
  remove: (name: string) => SecureStore.deleteItemAsync(name, options),
};
const noLegacy = { get: async () => null, remove: async () => undefined };
const store = createSecretStore(secure, noLegacy, Platform.OS === 'web');
async function readSession(): Promise<Session | null> {
  const raw = await store.get(key);
  if (!raw) return null;
  try {
    const value = JSON.parse(raw) as Session;
    if (typeof value.access_token === 'string' && typeof value.refresh_token === 'string' && value.refresh_token.length > 70) return value;
  } catch { /* corrupt session is discarded below */ }
  await store.remove(key);
  return null;
}
async function saveSession(value: Session) { await store.set(key, JSON.stringify(value)); setAccessToken(value.access_token); }

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const epoch = useRef(0);
  const pendingRefresh = useRef<Promise<boolean> | null>(null);
  const clear = useCallback(async () => { epoch.current++; setAccessToken(null); setUser(null); await store.remove(key); }, []);
  const renew = useCallback((): Promise<boolean> => {
    if (pendingRefresh.current) return pendingRefresh.current;
    const work = (async () => {
      const current = await readSession();
      if (!current) { await clear(); return false; }
      try {
        const next = await api.refresh(current.refresh_token);
        await saveSession(next);
        return true;
      } catch (error) {
        if (error instanceof HttpError && [400, 401, 403].includes(error.status)) { await clear(); return false; }
        throw error;
      }
    })();
    pendingRefresh.current = work;
    void work.finally(() => { if (pendingRefresh.current === work) pendingRefresh.current = null; }).catch(() => {});
    return work;
  }, [clear]);
  useEffect(() => { setRenewSession(renew); return () => setRenewSession(undefined); }, [renew]);
  useEffect(() => {
    let active = true;
    const restore = async () => {
      const started = epoch.current;
      try {
        const saved = await readSession();
        if (!saved || !active || started !== epoch.current) return;
        setAccessToken(saved.access_token);
        const response = await api.me();
        if (active && started === epoch.current) setUser(response.user);
      } catch (error) {
        if (error instanceof HttpError && error.status === 401) await clear();
        // Network errors keep the secure session for the next foreground retry.
      } finally { if (active) setLoading(false); }
    };
    void restore();
    const sub = AppState.addEventListener('change', state => { if (state === 'active') void restore(); });
    return () => { active = false; sub.remove(); };
  }, [clear]);
  const value = useMemo<Auth>(() => ({ user, loading,
    async login(email, password) { const result = await api.login(email.trim(), password); await saveSession(result); epoch.current++; setUser(result.user); },
    async signup(email, password, name, role) { const result = await api.signup({ email: email.trim(), password, full_name: name.trim(), role }); await saveSession(result); epoch.current++; setUser(result.user); },
    async loginWithGoogle(idToken, consent, role) { const result = await api.mobileGoogleLogin(idToken, consent, role); await saveSession(result); epoch.current++; setUser(result.user); },
    async refreshUser() { const response = await api.me(); setUser(response.user); },
    async logout() {
      const current = await readSession().catch(() => null);
      let revoked = !current;
      if (current) { try { await api.logout(current.refresh_token); revoked = true; } catch { revoked = false; } }
      await clear();
      return revoked;
    },
  }), [user, loading, clear]);
  return <Context.Provider value={value}>{children}</Context.Provider>;
}
export function useAuth() { const value = useContext(Context); if (!value) throw new Error('AuthProvider missing'); return value; }
