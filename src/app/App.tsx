import { QueryClientProvider } from '@tanstack/react-query';
import { ReactQueryDevtools } from '@tanstack/react-query-devtools';
import { useState } from 'react';
import { Provider } from 'react-redux';
import { createBrowserRouter, RouterProvider } from 'react-router-dom';
import { createQueryClient } from './queryClient';
import { routes } from './routes';
import { makeStore } from './store';

const router = createBrowserRouter(routes);

interface AppProps {
  /** Redux DevTools : `true` en développement seulement (fourni par `main.tsx`). */
  reduxDevTools?: boolean;
}

export function App({ reduxDevTools = false }: AppProps) {
  const [queryClient] = useState(() => createQueryClient());
  const [store] = useState(() => makeStore({ devTools: reduxDevTools }));
  return (
    <QueryClientProvider client={queryClient}>
      <Provider store={store}>
        <RouterProvider router={router} />
      </Provider>
      {/* Panneau du cache React Query (bouton flottant en bas à droite). Le paquet ne l'inclut que si
          NODE_ENV === 'development' : en production, ce composant ne rend rien et pèse quasi rien. */}
      <ReactQueryDevtools initialIsOpen={false} />
    </QueryClientProvider>
  );
}
