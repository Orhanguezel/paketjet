import { expect, test } from 'bun:test';
import { listingPayload, turkeyDate, validateListingForm, type ListingForm } from '../src/listingForm';

const sample: ListingForm = {
  from_city: 'İstanbul', to_city: 'Ankara', departure: '2099-10-12T14:30', arrival: '2099-10-12T17:00',
  vehicle_type: 'van', title: 'Rota', description: '', contact_name: 'Ada Yol', contact_phone: '05551234567', contact_email: '', contact_address: '',
};

test('listing dates use Turkey time regardless of device timezone', () => {
  expect(turkeyDate(sample.departure).toISOString()).toBe('2099-10-12T11:30:00.000Z');
  expect(listingPayload(sample).arrival_date).toBe('2099-10-12T14:00:00.000Z');
});

test('listing requires private contact and a future ordered route', () => {
  expect(validateListingForm(sample)).toBeNull();
  expect(validateListingForm({ ...sample, contact_phone: '123' })).toContain('telefon');
  expect(validateListingForm({ ...sample, arrival: '2099-10-12T09:00' })).toContain('Varış');
});
