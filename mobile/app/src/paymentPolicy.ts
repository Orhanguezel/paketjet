// Internal builds never initiate live card checkout or real bank transfers.
// This is a client safeguard; the backend remains the authority on availability.
export const allowRealPayment = process.env.EXPO_PUBLIC_PAYMENT_MODE === 'real';
