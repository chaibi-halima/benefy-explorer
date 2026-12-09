import { QueryClientProvider } from '@tanstack/react-query';
import { render } from '@testing-library/react';
import type { ReactElement } from 'react';
import { Provider } from 'react-redux';
import { createMemoryRouter, RouterProvider, type RouteObject } from 'react-router-dom';
import { demoUser } from '@/mocks/data';
import { useAuthStore } from '@/features/auth/authStore';
import { createQueryClient } from '@/app/queryClient';
import { routes as appRoutes } from '@/app/routes';
import { makeStore, type RootState } from '@/app/store';

export function loginAsDemoUser() {
  useAuthStore.setState({ token: 'demo-token', user: demoUser });
}

interface RenderOptions {
  /** État Redux de départ ; sans lui, chaque rendu part d'un store neuf (pas de `reset()` entre les tests). */
  preloadedState?: Partial<RootState>;
}

/** Rend un composant isolé avec les providers nécessaires. */
export function renderWithProviders(ui: ReactElement, { route = '/', ...options }: RenderOptions & { route?: string } = {}) {
  return renderRoutes([{ path: '*', element: ui }], route, options);
}

/** Rend l'application complète (vraies routes) à une URL donnée. */
export function renderApp(route = '/', options: RenderOptions = {}) {
  return renderRoutes(appRoutes, route, options);
}

function renderRoutes(routes: RouteObject[], route: string, { preloadedState }: RenderOptions) {
  const router = createMemoryRouter(routes, { initialEntries: [route] });
  // même config qu'en prod (gestion globale des 401), sans retry pour des tests rapides
  const queryClient = createQueryClient({ retry: false });
  const store = makeStore({ preloadedState });
  return {
    router,
    queryClient,
    store,
    ...render(
      <QueryClientProvider client={queryClient}>
        <Provider store={store}>
          <RouterProvider router={router} />
        </Provider>
      </QueryClientProvider>,
    ),
  };
}
