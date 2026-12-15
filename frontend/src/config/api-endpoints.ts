/**
 * PaketJet — API path sabitleri
 * api-client.ts NEXT_PUBLIC_API_URL'yi prefix olarak ekler,
 * bu dosya yalnızca path döner: "/api/..."
 */

export const API = {
  locations: {search: "/api/locations/search"},
  auth: {
    login:    "/api/auth/token",
    google:   "/api/auth/google",
    googleConfig: "/api/auth/google-config",
    register: "/api/auth/signup",
    logout:   "/api/auth/logout",
    me:       "/api/auth/user",
    refresh:  "/api/auth/token/refresh",
    forgotPassword: "/api/auth/password-reset/request",
    resetPassword:  "/api/auth/password-reset/confirm",
  },

  account: {
    deletionRequest: "/api/account/deletion-request",
  },

  ilanlar: {
    list:   "/api/ilanlar",
    my:     "/api/ilanlar/my",
    detail: (id: string) => `/api/ilanlar/${id}`,
    buy:    (id: string) => `/api/ilanlar/${id}/satin-al`,
    pay:    (id: string) => `/api/ilanlar/${id}/satin-al/odeme`,
    bankPay: (id: string) => `/api/ilanlar/${encodeURIComponent(id)}/satin-al/bank-transfer`,
    access: (id: string) => `/api/ilanlar/${encodeURIComponent(id)}/access`,
    contact:(id: string) => `/api/ilanlar/${id}/iletisim`,
    status: (id: string) => `/api/ilanlar/${id}/status`,
    photos: (id: string) => `/api/ilanlar/${id}/photos`,
  },

  payments: {availability: "/api/payments/availability", status: (ref: string) => `/api/payments/${encodeURIComponent(ref)}`, bankAvailability: "/api/payments/bank-transfer/availability", bankOrder: (ref: string) => `/api/payments/bank-transfer/${encodeURIComponent(ref)}`, bankReport: (ref: string) => `/api/payments/bank-transfer/${encodeURIComponent(ref)}/report`, shopierCheck: (ref: string) => `/api/payments/${encodeURIComponent(ref)}/shopier/check`},
  purchases: {
    mine: "/api/satin-aldiklarim",
    credits: "/api/ilan-alma-hakki",
    creditPackages: "/api/ilan-alma-hakki/paketler",
    buyCredits: "/api/ilan-alma-hakki/satin-al",
    bankBuyCredits: "/api/ilan-alma-hakki/satin-al/bank-transfer",
  },

  bookings: {
    list:    "/api/bookings",
    my:      "/api/bookings/my",
    detail:  (id: string) => `/api/bookings/${id}`,
    confirm: (id: string) => `/api/bookings/${id}/confirm`,
    cancel:  (id: string) => `/api/bookings/${id}/cancel`,
    status:  (id: string) => `/api/bookings/${id}/status`,
    payInitiate: (id: string) => `/api/bookings/${id}/pay`,
    bankDetails: "/api/bookings/bank-details",
  },

  wallet: {
    get:             "/api/wallet",
    transactions:    "/api/wallet/transactions",
    depositInitiate: "/api/wallet/deposit/initiate",
  },

  notifications: {
    list:        "/api/notifications",
    unreadCount: "/api/notifications/unread-count",
    markAllRead: "/api/notifications/mark-all-read",
    markRead:    (id: string) => `/api/notifications/${id}`,
  },

  profiles: {
    me:     "/api/profiles/me",
    update: "/api/profiles/me",
  },

  apiKeys: {
    list:   "/api/me/api-keys",
    revoke: (id: string) => `/api/me/api-keys/${encodeURIComponent(id)}`,
  },

  identity: {
    me:    "/api/identity/me",
    front: "/api/identity/me/front",
    back:  "/api/identity/me/back",
  },

  dashboard: {
    carrier:  "/api/dashboard/carrier",
    customer: "/api/dashboard/customer",
  },

  ratings: {
    create:         "/api/ratings",
    byBooking:      (bookingId: string) => `/api/ratings/booking/${bookingId}`,
    byCarrier:      (carrierId: string) => `/api/ratings/carrier/${carrierId}`,
    member:         (memberId: string) => `/api/ratings/member/${memberId}`,
    eligible:       '/api/ratings/eligible',
    purchase:       (purchaseId: string) => `/api/ratings/purchase/${purchaseId}`,
  },

  siteSettings: {
    list:       "/api/site_settings",
    byKey:      (key: string) => `/api/site_settings/${key}`,
    seoAll:     "/api/site_settings/seo",
    seoPage:    (pageKey: string) => `/api/site_settings/seo/${pageKey}`,
  },

  storage: {
    avatarUpload: "/api/storage/avatars/upload",
    assetByName: (folder: string, name: string) =>
      `/api/storage/assets/${encodeURIComponent(folder)}/${encodeURIComponent(name)}`,
  },

  contacts: {
    create: "/api/contacts",
  },

  customPages: {
    list: "/api/custom-pages",
    detail: (id: string) => `/api/custom-pages/${id}`,
    bySlug: (slug: string) => `/api/custom-pages/by-slug/${slug}`,
  },

  subscription: {
    plans:    "/api/subscription/plans",
    plan:     (id: string) => `/api/subscription/plans/${id}`,
    my:       "/api/subscription/my",
    purchase: "/api/subscription/purchase",
    cancel:   "/api/subscription/cancel",
    history:  "/api/subscription/history",
  },

  support: {
    faqs: "/api/support/faqs",
    tickets: "/api/support/tickets",
    myTickets: "/api/support/tickets/my",
  },
} as const;

// Geriye dönük uyumluluk (eski API_ENDPOINTS adını kullanıyorsa)
export const API_ENDPOINTS = API;
