import { expect, test } from 'bun:test';
import { addressProvince, searchWithAlternatives } from '../src/alternatives';
import type { ListingPage } from '../src/api';

const empty: ListingPage = { data: [], total: 0, page: 1, limit: 20 };
test('province comes only from an explicit address segment', () => {
  expect(addressProvince('Sarıyer, İstanbul, Türkiye')).toBe('İstanbul');
  expect(addressProvince('İstanbul çevresi')).toBeUndefined();
  expect(addressProvince('Köprü, bilinmeyen il')).toBeUndefined();
});

test('zero exact matches widen only an explicit province and retain date', async () => {
  const calls: Record<string, unknown>[] = [];
  const list = async (filter: Record<string, unknown>) => {
    calls.push(filter);
    return calls.length === 1 ? empty : { ...empty, total: 2 };
  };
  const result = await searchWithAlternatives(list, { from_city: 'Sarıyer, İstanbul', to_city: 'Ankara', date: '2026-10-15' });
  expect(calls).toHaveLength(2);
  expect(calls[1]).toMatchObject({ from_province: 'İstanbul', to_city: 'Ankara', date: '2026-10-15' });
  expect(calls[1]).not.toHaveProperty('from_city');
  expect(result.alternativeScope).toBe('Kalkış: İstanbul');
});
