import {
  clearFilters,
  explorerReducer,
  type ExplorerFilters,
  initialExplorerFilters,
  reset,
  selectExplorerFilters,
  setBenefit,
  setCategory,
  setFavoritesOnly,
  setQuery,
  setSort,
} from './explorerSlice';

// Un reducer est une fonction pure (état, action) → nouvel état : on le teste sans React ni store.
describe('explorerSlice', () => {
  const filtered: ExplorerFilters = {
    q: 'pain',
    category: 'bakery',
    benefit: 'meal',
    sort: 'rating',
    favoritesOnly: true,
  };

  it('part de filtres vides, triés par distance', () => {
    expect(explorerReducer(undefined, { type: '@@INIT' })).toEqual({
      q: '',
      category: undefined,
      benefit: undefined,
      sort: 'distance',
      favoritesOnly: false,
    });
  });

  it('met à jour chaque filtre', () => {
    let state = explorerReducer(initialExplorerFilters, setQuery('pain'));
    state = explorerReducer(state, setCategory('bakery'));
    state = explorerReducer(state, setBenefit('meal'));
    state = explorerReducer(state, setSort('rating'));
    state = explorerReducer(state, setFavoritesOnly(true));
    expect(state).toEqual(filtered);
  });

  it('retire la catégorie et l’avantage avec undefined', () => {
    let state = explorerReducer(filtered, setCategory(undefined));
    state = explorerReducer(state, setBenefit(undefined));
    expect(state).toMatchObject({ category: undefined, benefit: undefined });
  });

  it('clearFilters efface recherche, catégorie et avantage, mais garde le tri et « Favoris uniquement »', () => {
    expect(explorerReducer(filtered, clearFilters())).toEqual({
      ...initialExplorerFilters,
      sort: 'rating',
      favoritesOnly: true,
    });
  });

  it('reset revient à l’état initial', () => {
    expect(explorerReducer(filtered, reset())).toEqual(initialExplorerFilters);
  });

  it('ne modifie pas l’état reçu (immutabilité, garantie par Immer)', () => {
    const before = { ...filtered };
    explorerReducer(filtered, reset());
    expect(filtered).toEqual(before);
  });

  it('selectExplorerFilters lit la tranche « explorer » de l’état global', () => {
    expect(selectExplorerFilters({ explorer: filtered })).toBe(filtered);
  });
});
