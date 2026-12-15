import { screen, within } from '@testing-library/react';
import { loginAsDemoUser, renderApp } from '@/test/render';

// Simule un chunk qui ne se télécharge pas (réseau coupé, ou nouveau déploiement qui a supprimé
// l'ancien fichier) : une factory qui lève une erreur fait échouer l'import du module.
jest.mock('@/features/explorer/ExplorerPage', () => {
  throw new Error('Chargement du chunk impossible');
});

describe('Page dont le code ne se charge pas', () => {
  beforeEach(() => {
    loginAsDemoUser();
    // React Router journalise l'erreur interceptée : on garde la sortie des tests lisible
    jest.spyOn(console, 'error').mockImplementation(() => {});
  });
  afterEach(() => jest.restoreAllMocks());

  it('affiche la page d’erreur à la place de la page, en gardant la navigation', async () => {
    renderApp('/explorer');

    expect(
      await screen.findByRole('heading', { level: 1, name: 'Une erreur inattendue est survenue' }),
    ).toBeInTheDocument();
    expect(screen.getByRole('navigation', { name: 'Navigation principale' })).toBeInTheDocument();
  });

  it('laisse les autres pages fonctionner', async () => {
    renderApp('/transactions');

    const nav = await screen.findByRole('navigation', { name: 'Navigation principale' });
    expect(await screen.findByRole('heading', { level: 1, name: 'Mes opérations' })).toBeInTheDocument();
    expect(within(nav).getByRole('link', { name: 'Explorer' })).toBeInTheDocument();
  });
});
