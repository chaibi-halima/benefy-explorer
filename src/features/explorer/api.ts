import { queryOptions } from '@tanstack/react-query';
import { apiFetch } from '@/api/client';
import type { BenefitType, Merchant, MerchantCategory } from '@/api/types';

export interface MerchantSearch {
  q: string;
  category?: MerchantCategory;
  benefit?: BenefitType;
  sort: 'distance' | 'rating';
}

export const merchantKeys = {
  all: ['merchants'] as const,
  search: (s: MerchantSearch) => [...merchantKeys.all, 'search', s] as const,
  detail: (id: string) => [...merchantKeys.all, 'detail', id] as const,
};

export const merchantsQuery = (search: MerchantSearch) =>
  queryOptions({
    queryKey: merchantKeys.search(search),
    queryFn: ({ signal }) => apiFetch<Merchant[]>('/merchants', { query: { ...search }, signal }),
    staleTime: 60_000,
  });

/**
 * Détail d'un commerçant. Même `staleTime` que la liste : une donnée préchargée au survol
 * reste fraîche pendant 1 min, donc `prefetchQuery` ne relance pas la requête à chaque survol
 * et la page s'affiche sans chargement.
 */
export const merchantQuery = (id: string) =>
  queryOptions({
    queryKey: merchantKeys.detail(id),
    queryFn: ({ signal }) => apiFetch<Merchant>(`/merchants/${encodeURIComponent(id)}`, { signal }),
    staleTime: 60_000,
  });
