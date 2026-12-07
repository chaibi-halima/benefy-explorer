import { infiniteQueryOptions, keepPreviousData, queryOptions } from '@tanstack/react-query';
import { apiFetch } from '@/api/client';
import { type BenefitType, paginatedSchema, transactionSchema, type TransactionKind } from '@/api/types';

const transactionPageSchema = paginatedSchema(transactionSchema);

export interface TransactionFilters {
  benefit?: BenefitType;
  kind?: TransactionKind;
  page: number;
  pageSize: number;
}

export const transactionKeys = {
  all: ['transactions'] as const,
  list: (filters: TransactionFilters) => [...transactionKeys.all, 'list', filters] as const,
  infinite: (filters: TransactionListFilters, pageSize: number) =>
    [...transactionKeys.all, 'infinite', filters, pageSize] as const,
};

export const transactionsQuery = (filters: TransactionFilters) =>
  queryOptions({
    queryKey: transactionKeys.list(filters),
    queryFn: ({ signal }) =>
      apiFetch('/transactions', { query: { ...filters }, signal, schema: transactionPageSchema }),
    // garde la page précédente affichée pendant le chargement de la suivante (pas de "flash")
    placeholderData: keepPreviousData,
  });

export type TransactionListFilters = Pick<TransactionFilters, 'benefit' | 'kind'>;

/**
 * Liste en défilement infini. Clé distincte de `list` : le cache d'une requête infinie a la
 * forme `{ pages, pageParams }`, pas `Paginated`. Partager la clé avec `transactionsQuery`
 * ferait lire à l'un la donnée de l'autre. `transactionKeys.all` invalide les deux.
 */
export const transactionsInfiniteQuery = (filters: TransactionListFilters, pageSize = 10) =>
  infiniteQueryOptions({
    queryKey: transactionKeys.infinite(filters, pageSize),
    queryFn: ({ pageParam, signal }) =>
      apiFetch('/transactions', {
        query: { ...filters, page: pageParam, pageSize },
        signal,
        schema: transactionPageSchema,
      }),
    initialPageParam: 1,
    // undefined = plus de page : hasNextPage passe à false
    getNextPageParam: (last) => (last.page * last.pageSize < last.total ? last.page + 1 : undefined),
    // changement de filtre : l'ancienne liste reste affichée (grisée) jusqu'à la nouvelle réponse
    placeholderData: keepPreviousData,
  });
