const statusNames: Record<string, string> = {
  active: 'Aktif', paused: 'Durduruldu', pending_approval: 'İncelemede',
  cancelled: 'İptal edildi', sold: 'Satıldı', removed: 'Arşivlendi', completed: 'Tamamlandı', expired: 'Süresi doldu',
};

export function listingStatus(status: string, departure?: string | null) {
  if (status === 'active' && departure && new Date(departure).getTime() <= Date.now()) return statusNames.expired;
  return statusNames[status] || status;
}

export const vehicleNames: Record<string, string> = {
  car: 'Otomobil', van: 'Kamyonet', truck: 'Kamyon', motorcycle: 'Motosiklet', other: 'Diğer',
};
