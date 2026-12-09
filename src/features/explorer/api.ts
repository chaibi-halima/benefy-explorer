import { queryOptions } from '@tanstack/react-query';
import { apiFetch } from '@/api/client';
import { type BenefitType, type MerchantCategory, merchantSchema } from '@/api/types';

export interface MerchantSearch {
  q: string;
  category?: MerchantCategory;
  benefit?: BenefitType;
  sort: 'distance' | 'rating';
}

export const merchantKeys = {
  all: ['merchants'] as const,
  search: (s: MerchantSearch) => [...merchantKeys.all, 'search', s] as const,
};

export const merchantsQuery = (search: MerchantSearch) =>
  queryOptions({
    queryKey: merchantKeys.search(search),
    queryFn: ({ signal }) => apiFetch('/merchants', { query: { ...search }, signal, schema: merchantSchema.array() }),
    staleTime: 60_000,
  });

