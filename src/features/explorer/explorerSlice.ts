import { createSlice, type PayloadAction } from '@reduxjs/toolkit';
import type { BenefitType, MerchantCategory } from '@/api/types';
import type { MerchantSearch } from './api';

/**
 * État UI de la recherche (client state) → Redux Toolkit (ARCH-1, auparavant Zustand).
 * Les données serveur (liste de commerçants) restent dans React Query.
 */
export interface ExplorerFilters extends MerchantSearch {
  /** Filtre appliqué côté client : les favoris ne sont connus que du navigateur. */
  favoritesOnly: boolean;
}

export const initialExplorerFilters: ExplorerFilters = {
  q: '',
  category: undefined,
  benefit: undefined,
  sort: 'distance',
  favoritesOnly: false,
};

const explorerSlice = createSlice({
  name: 'explorer',
  initialState: initialExplorerFilters,
  // Immer : on écrit une mutation, RTK produit un nouvel état immuable.
  // Chaque reducer génère un action creator du même nom (`setQuery('pain')` → { type: 'explorer/setQuery', payload }).
  reducers: {
    setQuery(state, action: PayloadAction<string>) {
      state.q = action.payload;
    },
    setCategory(state, action: PayloadAction<MerchantCategory | undefined>) {
      state.category = action.payload;
    },
    setBenefit(state, action: PayloadAction<BenefitType | undefined>) {
      state.benefit = action.payload;
    },
    setSort(state, action: PayloadAction<MerchantSearch['sort']>) {
      state.sort = action.payload;
    },
    setFavoritesOnly(state, action: PayloadAction<boolean>) {
      state.favoritesOnly = action.payload;
    },
    /** Efface recherche, catégorie et avantage ; garde le tri et le mode « Favoris uniquement ». */
    clearFilters(state) {
      state.q = initialExplorerFilters.q;
      state.category = initialExplorerFilters.category;
      state.benefit = initialExplorerFilters.benefit;
    },
    // Retourner une valeur remplace l'état (au lieu de le « muter »)
    reset: () => initialExplorerFilters,
  },
});

export const { setQuery, setCategory, setBenefit, setSort, setFavoritesOnly, clearFilters, reset } =
  explorerSlice.actions;
export const explorerReducer = explorerSlice.reducer;

/**
 * Le sélecteur ne connaît que sa tranche : il ne dépend pas de `RootState` (défini dans `app/`),
 * ce qui évite un import circulaire feature → app → feature.
 */
export const selectExplorerFilters = (state: { explorer: ExplorerFilters }) => state.explorer;
