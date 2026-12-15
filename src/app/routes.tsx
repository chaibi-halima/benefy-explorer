import type { RouteObject } from 'react-router-dom';
import { LoginPage } from '@/features/auth/LoginPage';
import { RequireAuth } from '@/features/auth/RequireAuth';
import { loadWalletPage } from '@/features/wallet/loadWalletPage';
import { Loader } from '@/shared/ui/States';
import { Layout } from './Layout';
import { RouteErrorPage } from './RouteErrorPage';

// Code splitting (PERF-1) : chaque page a son propre chunk, téléchargé à la première visite.
// `route.lazy` plutôt que `React.lazy` : le router attend le chunk avant de changer de page (l'ancienne
// reste affichée), un chunk en échec va dans l'`errorElement`, et nos exports nommés suffisent.
// Login et Layout restent dans le chunk principal : ils s'affichent avant toute navigation.
export const routes: RouteObject[] = [
  {
    // Boundary racine : dernier filet, pour un plantage hors des pages (Layout, connexion).
    errorElement: <RouteErrorPage standalone />,
    children: [
      { path: '/login', element: <LoginPage /> },
      {
        element: <RequireAuth />,
        children: [
          {
            element: <Layout />,
            children: [
              {
                // Boundary des pages : une page qui plante est remplacée par l'erreur, l'en-tête et la
                // navigation restent utilisables ; React Router efface l'erreur à la navigation suivante.
                errorElement: <RouteErrorPage />,
                // Arrivée directe sur une page (lien partagé, rechargement) : affiché dans le Layout
                // pendant le téléchargement de son chunk. Les navigations suivantes gardent l'ancienne page.
                hydrateFallbackElement: <Loader label="Chargement de la page…" />,
                children: [
                  {
                    index: true,
                    // même fonction que le préchargement de LoginPage : un seul chunk
                    lazy: async () => ({ Component: (await loadWalletPage()).WalletPage }),
                  },
                  {
                    path: 'explorer',
                    lazy: async () => ({ Component: (await import('@/features/explorer/ExplorerPage')).ExplorerPage }),
                  },
                  {
                    path: 'explorer/:id',
                    lazy: async () => ({
                      Component: (await import('@/features/explorer/MerchantDetailPage')).MerchantDetailPage,
                    }),
                  },
                  {
                    path: 'transactions',
                    lazy: async () => ({
                      Component: (await import('@/features/transactions/TransactionsPage')).TransactionsPage,
                    }),
                  },
                  { path: '*', element: <p>Page introuvable</p> },
                ],
              },
            ],
          },
        ],
      },
    ],
  },
];
