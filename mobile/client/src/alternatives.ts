import { TURKEY_PROVINCES } from './turkeyProvinces';
import type { ListingPage } from './api';

export type SearchFilters = { from_city?: string; to_city?: string; date?: string; vehicle_type?: string; page?: number; limit?: number; from_province?: string; to_province?: string };

const normalize = (value: string) => value.trim().toLocaleLowerCase('tr-TR')
  .normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/ı/g, 'i');

export function addressProvince(address?: string): string | undefined {
  for (const part of (address ?? '').split(',').reverse()) {
    const province = TURKEY_PROVINCES.find(value => normalize(value) === normalize(part));
    if (province) return province;
  }
}

export async function searchWithAlternatives(list: (filters: SearchFilters) => Promise<ListingPage>, filters: SearchFilters) {
  const exact = await list(filters);
  if (exact.total > 0) return { ...exact, alternativeScope: null as string | null };
  const nearby: SearchFilters = { ...filters };
  const scope: string[] = [];
  for (const side of ['from', 'to'] as const) {
    const address = filters[`${side}_city`];
    const province = addressProvince(address);
    if (!province || normalize(province) === normalize(address ?? '')) continue;
    delete nearby[`${side}_city`];
    nearby[`${side}_province`] = province;
    scope.push(`${side === 'from' ? 'Kalkış' : 'Varış'}: ${province}`);
  }
  if (!scope.length) return { ...exact, alternativeScope: null };
  const alternatives = await list(nearby);
  return alternatives.total > 0 ? { ...alternatives, alternativeScope: scope.join(' · ') } : { ...exact, alternativeScope: null };
}
