import { MutationCache, QueryCache, QueryClient } from '@tanstack/react-query';
import { ApiError, isBusinessError } from '@/api/client';
import { useAuthStore } from '@/features/auth/authStore';
import { useToastStore } from '@/shared/ui/toastStore';

/** `meta` des mutations, typé pour toute l'application. */
interface AppMutationMeta extends Record<string, unknown> {
  /** Message du toast si la mutation échoue (réseau, erreur serveur). */
  errorMessage?: string;
}

declare module '@tanstack/react-query' {
  interface Register {
    mutationMeta: AppMutationMeta;
  }
}

const isUnauthorized = (error: Error) => error instanceof ApiError && error.status === 401;

export function createQueryClient({ retry = true }: { retry?: boolean } = {}) {
  return new QueryClient({
    queryCache: new QueryCache({
      // 401 global → déconnexion (le RequireAuth redirige vers /login)
      onError: (error) => {
        if (isUnauthorized(error)) useAuthStore.getState().logout();
      },
    }),
    // Appelé pour TOUTES les mutations, en plus de leurs propres onError (qui font le rollback, etc.)
    mutationCache: new MutationCache({
      onError: (error, _variables, _onMutateResult, mutation) => {
        if (isUnauthorized(error)) {
          useAuthStore.getState().logout();
          return;
        }
        // refus métier (422…) : l'écran l'affiche sur le bon champ, un toast ferait doublon
        if (isBusinessError(error)) return;
        useToastStore.getState().show(mutation.meta?.errorMessage ?? 'L’opération a échoué. Réessayez.');
      },
    }),
    defaultOptions: {
      queries: {
        retry: retry
          ? (failureCount, error) => !(error instanceof ApiError && error.status < 500) && failureCount < 2
          : false,
        refetchOnWindowFocus: false,
      },
    },
  });
}
