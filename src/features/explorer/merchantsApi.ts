import { createApi } from '@reduxjs/toolkit/query/react';
import { type Merchant, merchantSchema } from '@/api/types';
import { apiBaseQuery } from '@/api/rtkBaseQuery';

/**
 * Bonus ARCH-1 : le détail commerçant passe par RTK Query, pour comparer avec React Query
 * (`merchantsQuery` dans `api.ts`, toujours utilisé par la liste). Une seule feature, volontairement :
 * voir `docs/adr/001-state.md`.
 */
export const merchantsApi = createApi({
  reducerPath: 'merchantsApi',
  baseQuery: apiBaseQuery,
  // Le cache d'une page quittée est gardé 1 min (équivalent du `gcTime` de React Query)
  keepUnusedDataFor: 60,
  endpoints: (build) => ({
    getMerchant: build.query<Merchant, string>({
      query: (id) => ({ path: `/merchants/${encodeURIComponent(id)}`, schema: merchantSchema }),
    }),
  }),
});

export const { useGetMerchantQuery, usePrefetch } = merchantsApi;

/** Délai (secondes) pendant lequel une donnée préchargée n'est pas redemandée : `staleTime` de React Query. */
export const MERCHANT_FRESH_SECONDS = 60;
