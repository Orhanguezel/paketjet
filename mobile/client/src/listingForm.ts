export type ListingForm = {
  from_city: string; to_city: string; departure: string; arrival: string;
  vehicle_type: 'car' | 'van' | 'truck' | 'motorcycle' | 'other';
  title: string; description: string; contact_name: string; contact_phone: string; contact_email: string; contact_address: string;
};

export function turkeyDate(value: string): Date {
  return new Date(`${value}:00+03:00`);
}

export function validateListingForm(form: ListingForm): string | null {
  if (!form.from_city.trim() || !form.to_city.trim()) return 'Kalkış ve varış adreslerini yaz.';
  const departure = turkeyDate(form.departure);
  const arrival = form.arrival ? turkeyDate(form.arrival) : null;
  if (!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(form.departure) || !Number.isFinite(departure.getTime()) || departure.getTime() <= Date.now()) return 'Hareket tarihi gelecekte olmalı. Saatler Türkiye saatidir.';
  if (arrival && (!Number.isFinite(arrival.getTime()) || arrival < departure)) return 'Varış hareketten önce olamaz.';
  if (form.title.length > 255 || form.description.length > 4000) return 'Başlık en fazla 255, açıklama en fazla 4000 karakter olabilir.';
  if (!form.contact_name.trim() || form.contact_name.length > 160) return 'İletişim için ad soyad gerekli.';
  if (!/^\+?[0-9 ()-]{10,25}$/.test(form.contact_phone.trim())) return 'Geçerli bir telefon numarası yaz.';
  if (form.contact_email.trim() && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.contact_email.trim())) return 'Geçerli bir e-posta adresi yaz.';
  if (form.contact_address.length > 1000) return 'İletişim adresi en fazla 1000 karakter olabilir.';
  return null;
}

export function listingPayload(form: ListingForm) {
  return {
    from_city: form.from_city.trim(), to_city: form.to_city.trim(),
    departure_date: turkeyDate(form.departure).toISOString(), arrival_date: form.arrival ? turkeyDate(form.arrival).toISOString() : null,
    vehicle_type: form.vehicle_type, title: form.title.trim(), description: form.description.trim(),
    contact_name: form.contact_name.trim(), contact_phone: form.contact_phone.trim(),
    contact_email: form.contact_email.trim() || null, contact_address: form.contact_address.trim() || null,
  };
}
