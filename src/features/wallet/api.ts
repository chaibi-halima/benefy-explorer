import { queryOptions, useMutation } from '@tanstack/react-query';
import { apiFetch } from '@/api/client';
import { type TransferRequest, walletSchema } from '@/api/types';
// Exception assumée à « une feature n'importe pas une autre » : un transfert crée des opérations,
// le portefeuille doit donc pouvoir invalider leur cache. Les clés sont l'API publique de la feature.
import { transactionKeys } from '@/features/transactions/api';
import { applyTransfer } from './transfer';

/** Les query keys sont centralisées par feature : facilite l'invalidation ciblée. */
export const walletKeys = {
  all: ['wallets'] as const,
};

export const walletsQuery = () =>
  queryOptions({
    queryKey: walletKeys.all,
    queryFn: ({ signal }) => apiFetch('/wallets', { signal, schema: walletSchema.array() }),
    staleTime: 30_000,
  });

export const postTransfer = (body: TransferRequest) =>
  apiFetch('/wallets/transfer', { method: 'POST', body, schema: walletSchema.array() });

/**
 * Transfert avec mise à jour optimiste : les soldes changent à l'écran avant la réponse du serveur,
 * et reviennent à leur valeur d'avant si le serveur refuse.
 */
export function useTransfer() {
  return useMutation({
    mutationFn: postTransfer,
    // toast global en cas d'échec réseau ou serveur (MutationCache dans app/queryClient.ts)
    meta: { errorMessage: 'Le transfert a échoué. Réessayez.' },
    onMutate: async (request, { client }) => {
      // un refetch déjà en vol écraserait la mise à jour optimiste en arrivant
      await client.cancelQueries({ queryKey: walletKeys.all });
      const previous = client.getQueryData(walletsQuery().queryKey);
      if (previous) client.setQueryData(walletsQuery().queryKey, applyTransfer(previous, request));
      // transmis à onError (3e argument) pour le rollback
      return { previous };
    },
    onError: (_error, _request, onMutateResult, { client }) => {
      if (onMutateResult?.previous) client.setQueryData(walletsQuery().queryKey, onMutateResult.previous);
    },
    // succès comme échec : on se resynchronise sur le serveur, seule source de vérité
    onSettled: (_data, _error, _request, _onMutateResult, { client }) =>
      Promise.all([
        client.invalidateQueries({ queryKey: walletKeys.all }),
        client.invalidateQueries({ queryKey: transactionKeys.all }),
      ]),
  });
}
