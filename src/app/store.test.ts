import { compose } from '@reduxjs/toolkit';

// L'extension Redux DevTools s'annonce par ce global. RTK le lit au chargement de son module :
// on pose un faux global, puis on recharge le store (resetModules + import dynamique).
const extensionCompose = jest.fn(() => compose);

describe('makeStore : Redux DevTools', () => {
  beforeEach(() => {
    jest.resetModules();
    extensionCompose.mockClear();
    Object.assign(window, { __REDUX_DEVTOOLS_EXTENSION_COMPOSE__: extensionCompose });
  });

  afterEach(() => {
    Reflect.deleteProperty(window, '__REDUX_DEVTOOLS_EXTENSION_COMPOSE__');
  });

  it('ne branche pas les devtools par défaut (production, tests) : l’état n’est pas exposé', async () => {
    const { makeStore } = await import('./store');
    makeStore();
    expect(extensionCompose).not.toHaveBeenCalled();
  });

  it('branche les devtools quand on les demande (développement)', async () => {
    const { makeStore } = await import('./store');
    makeStore({ devTools: true });
    expect(extensionCompose).toHaveBeenCalledTimes(1);
  });

  it('accepte un état de départ', async () => {
    const { makeStore } = await import('./store');
    const store = makeStore({ preloadedState: { explorer: { q: 'pain', sort: 'rating', favoritesOnly: true } } });
    expect(store.getState().explorer).toMatchObject({ q: 'pain', sort: 'rating', favoritesOnly: true });
  });
});
