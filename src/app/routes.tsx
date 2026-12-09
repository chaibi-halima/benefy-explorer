import type { RouteObject } from 'react-router-dom';
import { LoginPage } from '@/features/auth/LoginPage';
import { RequireAuth } from '@/features/auth/RequireAuth';
import { ExplorerPage } from '@/features/explorer/ExplorerPage';
import { MerchantDetailPage } from '@/features/explorer/MerchantDetailPage';
import { TransactionsPage } from '@/features/transactions/TransactionsPage';
import { WalletPage } from '@/features/wallet/WalletPage';
import { Layout } from './Layout';
import { RouteErrorPage } from './RouteErrorPage';

// TODO (ticket PERF-1) : charger Explorer et Transactions en lazy() + Suspense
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
                children: [
                  { index: true, element: <WalletPage /> },
                  { path: 'explorer', element: <ExplorerPage /> },
                  { path: 'explorer/:id', element: <MerchantDetailPage /> },
                  { path: 'transactions', element: <TransactionsPage /> },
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
