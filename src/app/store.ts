import { combineReducers, configureStore } from '@reduxjs/toolkit';
import { useDispatch, useSelector } from 'react-redux';
import { explorerReducer } from '@/features/explorer/explorerSlice';

const rootReducer = combineReducers({
  explorer: explorerReducer,
});

export type RootState = ReturnType<typeof rootReducer>;

/**
 * Une fabrique plutôt qu'un store singleton : chaque test (et chaque story) part d'un store neuf,
 * éventuellement pré-rempli (`preloadedState`), sans `reset()` à appeler entre deux tests.
 */
export function makeStore(preloadedState?: Partial<RootState>) {
  return configureStore({ reducer: rootReducer, preloadedState });
}

export type AppStore = ReturnType<typeof makeStore>;
export type AppDispatch = AppStore['dispatch'];

// Hooks typés une fois pour toutes : les composants n'importent jamais `useSelector` / `useDispatch` bruts.
export const useAppSelector = useSelector.withTypes<RootState>();
export const useAppDispatch = useDispatch.withTypes<AppDispatch>();
