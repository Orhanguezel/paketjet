import { Platform } from 'react-native';
import * as SecureStore from 'expo-secure-store';
import { createSecretStore } from '@paketjet/mobile-core/secret-store';

const key = 'paketjet.payment.v1';
const opts = { keychainAccessible: SecureStore.WHEN_UNLOCKED_THIS_DEVICE_ONLY };
const store = createSecretStore({
  available: () => SecureStore.isAvailableAsync(),
  get: name => SecureStore.getItemAsync(name, opts),
  set: (name, value) => SecureStore.setItemAsync(name, value, opts),
  remove: name => SecureStore.deleteItemAsync(name, opts),
}, { get: async () => null, remove: async () => undefined }, Platform.OS === 'web');

export type PendingPayment = { ref: string; checkoutUrl: string; createdAt: number };
export async function savePendingPayment(value: PendingPayment) { await store.set(key, JSON.stringify(value)); }
export async function getPendingPayment(): Promise<PendingPayment | null> {
  const raw = await store.get(key);
  if (!raw) return null;
  try {
    const value = JSON.parse(raw) as PendingPayment;
    if (/^[0-9a-f-]{36}$/i.test(value.ref) && (value.checkoutUrl === '' || /^https:\/\//.test(value.checkoutUrl)) && Number.isFinite(value.createdAt)) return value;
  } catch { /* invalid local state is removed */ }
  await store.remove(key);
  return null;
}
export async function clearPendingPayment() { await store.remove(key); }
