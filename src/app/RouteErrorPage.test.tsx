import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { loginAsDemoUser, renderApp } from '@/test/render';

// Simule un bug de rendu dans une page : une exception levée pendant le rendu.
jest.mock('@/features/transactions/TransactionsPage', () => ({
  TransactionsPage: () => {
    throw new Error('Bug de rendu simulé');
  },
}));

describe('Page qui plante (Error Boundary de route)', () => {
  beforeEach(() => {
    loginAsDemoUser();
    // React et React Router journalisent l'erreur interceptée : on garde la sortie des tests lisible
    jest.spyOn(console, 'error').mockImplementation(() => {});
  });
  afterEach(() => jest.restoreAllMocks());

  it('affiche une erreur à la place de la page, en gardant la navigation', async () => {
    renderApp('/transactions');

    const title = await screen.findByRole('heading', { level: 1, name: 'Une erreur inattendue est survenue' });
    expect(title).toHaveFocus();
    expect(screen.getByRole('link', { name: 'Retour à l’accueil' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Recharger la page' })).toBeInTheDocument();
    // le reste de l'application fonctionne : en-tête et navigation sont toujours là
    expect(screen.getByRole('navigation', { name: 'Navigation principale' })).toBeInTheDocument();
  });

  it('se rétablit quand on change de page', async () => {
    const user = userEvent.setup();
    renderApp('/transactions');
    await screen.findByRole('heading', { name: 'Une erreur inattendue est survenue' });

    const nav = screen.getByRole('navigation', { name: 'Navigation principale' });
    await user.click(within(nav).getByRole('link', { name: 'Accueil' }));

    expect(await screen.findByRole('article', { name: 'Repas' })).toBeInTheDocument();
    expect(screen.queryByRole('heading', { name: 'Une erreur inattendue est survenue' })).not.toBeInTheDocument();
  });
});
