import { combineReducers, configureStore, isRejectedWithValue, type Middleware } from '@reduxjs/toolkit';
import { useDispatch, useSelector } from 'react-redux';
import { isApiErrorPayload } from '@/api/rtkBaseQuery';
import { useAuthStore } from '@/features/auth/authStore';
import { explorerReducer } from '@/features/explorer/explorerSlice';
import { merchantsApi } from '@/features/explorer/merchantsApi';

const rootReducer = combineReducers({
  explorer: explorerReducer,
  [merchantsApi.reducerPath]: merchantsApi.reducer,
});

/**
 * 401 sur une requête RTK Query → déconnexion. Pendant de `QueryCache.onError` (queryClient.ts) :
 * avec deux bibliothèques de requêtes, la règle « une 401 est traitée à un seul endroit » devient deux endroits.
 */
const logoutOnUnauthorized: Middleware = () => (next) => (action) => {
  if (isRejectedWithValue(action) && isApiErrorPayload(action.payload) && action.payload.status === 401) {
    useAuthStore.getState().logout();
  }
  return next(action);
};

export type RootState = ReturnType<typeof rootReducer>;

interface MakeStoreOptions {
  preloadedState?: Partial<RootState>;
  /**
   * Branche l'extension Redux DevTools. `configureStore` l'active par défaut, même en production, ce qui
   * expose l'état et permet de rejouer des actions : on inverse ce défaut. Seul `main.tsx` lit
   * `import.meta.env` et passe `true` en développement.
   */
  devTools?: boolean;
}

/**
 * Une fabrique plutôt qu'un store singleton : chaque test (et chaque story) part d'un store neuf,
 * éventuellement pré-rempli (`preloadedState`), sans `reset()` à appeler entre deux tests.
 */
export function makeStore({ preloadedState, devTools = false }: MakeStoreOptions = {}) {
  return configureStore({
    reducer: rootReducer,
    preloadedState,
    devTools,
    // Le middleware de l'API gère le cache : abonnements, durée de vie, préchargement
    middleware: (getDefaultMiddleware) => getDefaultMiddleware().concat(merchantsApi.middleware, logoutOnUnauthorized),
  });
}

export type AppStore = ReturnType<typeof makeStore>;
export type AppDispatch = AppStore['dispatch'];

// Hooks typés une fois pour toutes : les composants n'importent jamais `useSelector` / `useDispatch` bruts.
export const useAppSelector = useSelector.withTypes<RootState>();
export const useAppDispatch = useDispatch.withTypes<AppDispatch>();
