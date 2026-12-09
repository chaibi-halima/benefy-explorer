import { screen } from '@testing-library/react';
import { renderApp } from '@/test/render';

// Une route hors du Layout (la connexion) plante : c'est le boundary racine qui la rattrape.
jest.mock('@/features/auth/LoginPage', () => ({
  LoginPage: () => {
    throw new Error('Bug de rendu simulé');
  },
}));

describe('Error Boundary racine', () => {
  beforeEach(() => jest.spyOn(console, 'error').mockImplementation(() => {}));
  afterEach(() => jest.restoreAllMocks());

  it('affiche une erreur même en dehors du Layout', async () => {
    renderApp('/login');

    expect(await screen.findByRole('heading', { name: 'Une erreur inattendue est survenue' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Retour à l’accueil' })).toBeInTheDocument();
  });
});
