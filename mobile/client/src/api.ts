import { fetchWithPolicy, HttpError } from '@paketjet/mobile-core/transport';

export type User = { id: string; email: string; full_name?: string | null; role?: 'customer' | 'carrier' | 'admin' };
export type Listing = {
  id: string; slug?: string; title?: string | null; from_city: string; to_city: string;
  member_id?: string | null; from_location?: Location | null; to_location?: Location | null;
  from_district?: string | null; to_district?: string | null; departure_date: string;
  vehicle_type: string; description?: string | null; member_name?: string | null;
  contact_locked?: boolean; status: string; photos?: { id: string; url: string; order: number }[];
  arrival_date?: string | null; contact_name?: string | null; contact_phone?: string | null; contact_email?: string | null; contact_address?: string | null;
};
export type ListingPage = { data: Listing[]; total: number; page: number; limit: number };
export type ListingPhoto = { id: string; ilan_id: string; url: string; order: number };
export type Purchase = { id: string; ilan_id: string; from_city?: string | null; to_city?: string | null; title?: string | null; created_at: string; contact?: { name?: string | null; phone?: string | null; email?: string | null; address?: string | null } | null };
export type Access = { is_owner: boolean; contact: Purchase['contact']; balance: number; state: 'purchased' | 'owner' | 'unavailable' | 'credit' | 'card' };
export type Notice = { id: string; title: string; message: string; is_read: boolean; created_at: string };
export type Location = { id?: string; label: string; city?: string; district?: string; lat?: number; lng?: number };
export type MobileTokens = { access_token: string; refresh_token: string; token_type: 'bearer' };
export type MobileAuthResponse = MobileTokens & { user: User };
export type PaymentStatus = { payment_ref: string; kind: 'listing' | 'credits'; provider: string; ilan_id: string | null; amount: string; state: 'initializing' | 'pending' | 'completed' | 'failed' | 'review' | 'refund_pending' | 'refunded'; error_code: string | null };
export type CreditPackage = { key: string; credits: number; price: number };
export type CreditLedgerItem = { id: string; delta: number; reason: string; balance_after: number; created_at: string };
export type Credits = { balance: number; ledger: CreditLedgerItem[] };
export type MemberRatings = { member_id: string; member_name: string; average: number | null; total: number; data: { id: string; score: number; comment: string | null; created_at: string }[] };
export type EligibleRating = { purchase_id: string; member_id: string; member_name: string; title: string; created_at: string; rated: boolean };
export type Profile = { full_name?: string | null; phone?: string | null; avatar_url?: string | null; city?: string | null };
export type BankAvailability = { enabled: boolean; mode: 'test' | 'real' | null; provider: 'bank_test' | 'bank_transfer' | null; bank_details: null | { iban: string; account_name: string; bank_name: string; description: string } };
export type BankOrder = BankAvailability & { amount: number | string; state?: string; expires_at?: string; transfer_description: string; conversationId?: string };
export type DeletionRequest = { id: string; status: 'pending' | 'completed' | 'rejected' | 'cancelled'; requested_at: string; due_at: string; review_note?: string | null };
export type IdentityDocument = { status: 'pending' | 'approved' | 'rejected'; reject_reason: string | null; uploaded_at: string; version: number };
export type IdentityState = { front: IdentityDocument | null; back: IdentityDocument | null };
export type IdentitySide = keyof IdentityState;
type NativeFile = Blob | { uri: string; name: string; type: string };
function fileBody(file: NativeFile, name: string) {
  const body = new FormData();
  if (file instanceof Blob) body.append('file', file, name);
  else body.append('file', file as unknown as Blob);
  return body;
}

export function createPaketjetApi(origin: string | undefined, token: () => string | null = () => null, onUnauthorized?: () => Promise<boolean>) {
  if (!origin) throw new Error('EXPO_PUBLIC_API_URL is required');
  const url = new URL(origin);
  if (url.protocol !== 'https:' || url.username || url.password || url.pathname !== '/' || url.search || url.hash) {
    throw new Error('EXPO_PUBLIC_API_URL must be a credential-free HTTPS origin');
  }
  async function request<T>(path: string, init: RequestInit = {}, attemptedRefresh = false): Promise<T> {
    if (!path.startsWith('/api/')) throw new Error('API path must begin with /api/');
    const response = await fetchWithPolicy(`${origin}${path}`, {
      ...init,
      headers: { Accept: 'application/json', ...(init.body && !(init.body instanceof FormData) ? { 'Content-Type': 'application/json' } : {}), ...(token() ? { Authorization: `Bearer ${token()}` } : {}), ...init.headers },
    });
    const body = await response.json().catch(() => null) as T | { error?: { message?: string } } | null;
    if (!response.ok) {
      if (response.status === 401 && token() && !attemptedRefresh && onUnauthorized && await onUnauthorized()) {
        return request<T>(path, init, true);
      }
      throw new HttpError(response.status, (body && typeof body === 'object' && 'error' in body && body.error?.message) || `HTTP ${response.status}`);
    }
    return body as T;
  }
  const query = (filters: Record<string, string | number | undefined>) => {
    const q = new URLSearchParams();
    Object.entries(filters).forEach(([key, value]) => { if (value !== undefined && value !== '') q.set(key, String(value)); });
    return q.size ? `?${q}` : '';
  };
  return {
    request,
    listings: (filters: { from_city?: string; to_city?: string; from_province?: string; to_province?: string; date?: string; vehicle_type?: string; page?: number; limit?: number } = {}) => request<ListingPage>(`/api/ilanlar${query(filters)}`),
    locations: (text: string) => request<{ data: Location[] }>(`/api/locations/search${query({ q: text })}`),
    listing: (id: string) => request<Listing>(`/api/ilanlar/${encodeURIComponent(id)}`),
    myListings: () => request<Listing[]>('/api/ilanlar/my'),
    myListingsPage: (page = 1) => request<ListingPage>(`/api/ilanlar/my-page${query({ page, limit: 20 })}`),
    myListing: (id: string) => request<Listing>(`/api/ilanlar/${encodeURIComponent(id)}/owner`),
    createListing: (body: Record<string, unknown>) => request<Listing>('/api/ilanlar', { method: 'POST', body: JSON.stringify(body) }),
    updateListing: (id: string, body: Record<string, unknown>) => request<Listing>(`/api/ilanlar/${encodeURIComponent(id)}`, { method: 'PUT', body: JSON.stringify(body) }),
    updateListingStatus: (id: string, status: 'paused' | 'pending_approval') => request<Listing>(`/api/ilanlar/${encodeURIComponent(id)}/status`, { method: 'PATCH', body: JSON.stringify({ status }) }),
    archiveListing: (id: string) => request<{ ok: boolean }>(`/api/ilanlar/${encodeURIComponent(id)}`, { method: 'DELETE' }),
    listingPhotos: (id: string) => request<{ data: ListingPhoto[] }>(`/api/ilanlar/${encodeURIComponent(id)}/photos`),
    uploadListingPhoto: (id: string, file: NativeFile) => request<ListingPhoto>(`/api/ilanlar/${encodeURIComponent(id)}/photos`, { method: 'POST', body: fileBody(file, 'ilan-fotografi.jpg') }),
    deleteListingPhoto: (id: string, photoId: string) => request<{ ok: boolean }>(`/api/ilanlar/${encodeURIComponent(id)}/photos/${encodeURIComponent(photoId)}`, { method: 'DELETE' }),
    orderListingPhotos: (id: string, ids: string[]) => request<{ ok: boolean }>(`/api/ilanlar/${encodeURIComponent(id)}/photos/order`, { method: 'PATCH', body: JSON.stringify({ ids }) }),
    listingAccess: (id: string) => request<Access>(`/api/ilanlar/${encodeURIComponent(id)}/access`),
    purchases: () => request<{ data: Purchase[] }>('/api/satin-aldiklarim'),
    credits: () => request<Credits>('/api/ilan-alma-hakki'),
    listingCreditPrice: () => request<{ value: number | string }>('/api/site_settings/pricing.listing_credit_price'),
    memberRatings: (id: string) => request<MemberRatings>(`/api/ratings/member/${encodeURIComponent(id)}`),
    eligibleRatings: () => request<{ data: EligibleRating[] }>('/api/ratings/eligible'),
    submitRating: (purchaseId: string, score: number, comment: string) => request<{ ok: true; id: string }>(`/api/ratings/purchase/${encodeURIComponent(purchaseId)}`, { method: 'POST', body: JSON.stringify({ score, comment }) }),
    creditPackages: () => request<{ data: CreditPackage[] }>('/api/ilan-alma-hakki/paketler'),
    paymentAvailability: () => request<{ provider: string | null; enabled: boolean; reason: string | null }>('/api/payments/availability'),
    bankAvailability: () => request<BankAvailability>('/api/payments/bank-transfer/availability'),
    bankOrder: (ref: string) => request<BankOrder>(`/api/payments/bank-transfer/${encodeURIComponent(ref)}`),
    reportBankTransfer: (ref: string) => request<{ ok: boolean; state: string }>(`/api/payments/bank-transfer/${encodeURIComponent(ref)}/report`, { method: 'POST', body: '{}' }),
    buyCreditsByBank: (key: string) => request<BankOrder & { conversationId: string }>('/api/ilan-alma-hakki/satin-al/bank-transfer', { method: 'POST', body: JSON.stringify({ package_key: key, terms_accepted: true }) }),
    buyListingByBank: (id: string, estimatedValue: number) => request<BankOrder & { conversationId: string }>(`/api/ilanlar/${encodeURIComponent(id)}/satin-al/bank-transfer`, { method: 'POST', body: JSON.stringify({ estimated_value: estimatedValue, estimated_value_currency: 'TRY', content_declared: true, terms_accepted: true }) }),
    buyCreditPackage: (key: string) => request<{ redirectUrl: string; conversationId: string; amount: number }>('/api/ilan-alma-hakki/satin-al', { method: 'POST', body: JSON.stringify({ package_key: key, terms_accepted: true }) }),
    notices: (page = 1) => request<{ data: Notice[]; total: number; page: number; limit: number }>(`/api/notifications${query({ page, limit: 20 })}`),
    markNoticeRead: (id: string) => request<Notice>(`/api/notifications/${encodeURIComponent(id)}`, { method: 'PATCH', body: '{}' }),
    markAllNoticesRead: () => request<{ ok: boolean }>('/api/notifications/mark-all-read', { method: 'POST', body: '{}' }),
    profile: () => request<Profile | null>('/api/profiles/me'),
    updateProfile: (body: Partial<Pick<Profile, 'full_name' | 'phone' | 'avatar_url'>>) => request<Profile>('/api/profiles/me', { method: 'PATCH', body: JSON.stringify(body) }),
    uploadAvatar: (file: NativeFile) => request<{ url: string }>('/api/storage/avatars/upload', { method: 'POST', body: fileBody(file, 'profil.jpg') }),
    identity: () => request<IdentityState>('/api/identity/me'),
    uploadIdentity: (side: IdentitySide, file: NativeFile) => request<IdentityState>(`/api/identity/me/${side}`, { method: 'POST', body: fileBody(file, `kimlik-${side}.jpg`) }),
    deleteIdentity: (side: IdentitySide) => request<IdentityState>(`/api/identity/me/${side}`, { method: 'DELETE' }),
    deletionRequest: () => request<{ request: DeletionRequest | null; sla_days: number }>('/api/account/deletion-request'),
    createDeletionRequest: (email: string, reason = '') => request<{ request: DeletionRequest; sla_days: number }>('/api/account/deletion-request', { method: 'POST', body: JSON.stringify({ confirm_email: email, reason, source: 'mobile' }) }),
    cancelDeletionRequest: () => request<{ request: DeletionRequest }>('/api/account/deletion-request', { method: 'DELETE' }),
    requestPasswordReset: (email: string) => request<{ ok: boolean }>('/api/auth/password-reset/request', { method: 'POST', body: JSON.stringify({ email }) }, true),
    purchaseListing: (id: string, estimatedValue: number) => request<{ contact: Purchase['contact']; credit_balance: number }>(`/api/ilanlar/${encodeURIComponent(id)}/satin-al`, { method: 'POST', body: JSON.stringify({ estimated_value: estimatedValue, estimated_value_currency: 'TRY', content_declared: true, terms_accepted: true }) }),
    startListingPayment: (id: string, estimatedValue: number) => request<{ redirectUrl: string; conversationId: string; amount: number }>(`/api/ilanlar/${encodeURIComponent(id)}/satin-al/odeme`, { method: 'POST', body: JSON.stringify({ estimated_value: estimatedValue, estimated_value_currency: 'TRY', content_declared: true, terms_accepted: true }) }),
    paymentStatus: (ref: string) => request<PaymentStatus>(`/api/payments/${encodeURIComponent(ref)}`),
    checkShopierPayment: (ref: string) => request<{ state: string }>(`/api/payments/${encodeURIComponent(ref)}/shopier/check`, { method: 'POST', body: '{}' }),
    login: (email: string, password: string) => request<MobileAuthResponse>('/api/auth/mobile/login', { method: 'POST', body: JSON.stringify({ email, password, grant_type: 'password' }) }, true),
    signup: (body: { email: string; password: string; full_name: string; role: 'customer' | 'carrier' }) => request<MobileAuthResponse>('/api/auth/mobile/signup', { method: 'POST', body: JSON.stringify({ email: body.email, password: body.password, full_name: body.full_name, ...(body.role === 'carrier' ? { options: { data: { role: 'carrier' } } } : {}), rules_accepted: true, kvkk_explicit_consent: true }) }, true),
    mobileGoogleConfig: () => request<{ android: boolean; ios: boolean }>('/api/auth/mobile/google-config'),
    mobileGoogleLogin: (idToken: string, consent: boolean, role: 'customer' | 'carrier') => request<MobileAuthResponse>('/api/auth/mobile/google', { method: 'POST', body: JSON.stringify({ id_token: idToken, rules_accepted: consent, kvkk_explicit_consent: consent, role }) }, true),
    refresh: (refreshToken: string) => request<MobileTokens>('/api/auth/mobile/refresh', { method: 'POST', body: JSON.stringify({ refresh_token: refreshToken }) }, true),
    me: () => request<{ user: User }>('/api/auth/user'),
    logout: (refreshToken: string) => request<void>('/api/auth/mobile/logout', { method: 'POST', body: JSON.stringify({ refresh_token: refreshToken }) }, true),
  };
}
