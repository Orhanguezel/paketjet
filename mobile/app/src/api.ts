import { createPaketjetApi } from '@paketjet/mobile-client';

let accessToken: string | null = null;
let renewSession: (() => Promise<boolean>) | undefined;
export const setAccessToken = (value: string | null) => { accessToken = value; };
export const setRenewSession = (handler: (() => Promise<boolean>) | undefined) => { renewSession = handler; };
export const api = createPaketjetApi(process.env.EXPO_PUBLIC_API_URL, () => accessToken, async () => renewSession ? renewSession() : false);
