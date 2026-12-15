const messages: Record<string, string> = {
  invalid_credentials: 'E-posta veya şifre hatalı.',
  user_exists: 'Bu e-posta ile bir hesap zaten var.',
  invalid_body: 'Bilgileri kontrol edip yeniden dene.',
  unavailable: 'Bu ilan artık satın alınamıyor.',
  insufficient_credit: 'Yeterli ilan alma hakkın yok.',
  terms_acceptance_required: 'Koşulları kabul etmelisin.',
  payment_pending: 'Bu ilan için bekleyen ödeme var. Ödeme durumunu kontrol et.',
  invalid_transition: 'İlanın durumu bu işlem için uygun değil.',
  listing_closed: 'Bu ilan artık açık değil.',
  approval_required: 'İlan yeniden incelemeye gönderilmeli.',
  confirm_email_mismatch: 'Hesap e-postası eşleşmiyor.',
  payments_unavailable: 'Ödeme şu anda kullanılamıyor.',
  bank_transfer_unavailable: 'Havale şu anda kullanılamıyor.',
};

export function userError(error: unknown, fallback = 'İşlem tamamlanamadı. Yeniden dene.') {
  if (!(error instanceof Error)) return fallback;
  return messages[error.message] || (/^[a-z_]+$/.test(error.message) ? fallback : error.message);
}
