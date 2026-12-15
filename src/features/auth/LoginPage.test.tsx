import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { loadWalletPage } from '@/features/wallet/loadWalletPage';
import { renderApp } from '@/test/render';

// Espion sur le chargement du chunk de l'accueil, qui garde le vrai comportement
jest.mock('@/features/wallet/loadWalletPage', () => {
  const actual = jest.requireActual<typeof import('@/features/wallet/loadWalletPage')>(
    '@/features/wallet/loadWalletPage',
  );
  return { loadWalletPage: jest.fn(actual.loadWalletPage) };
});

describe('Connexion', () => {
  it("précharge la page d'accueil dès que l'utilisateur commence à remplir le formulaire", async () => {
    const user = userEvent.setup();
    renderApp('/login');
    const password = await screen.findByLabelText('Mot de passe');
    expect(loadWalletPage).not.toHaveBeenCalled();

    await user.click(password);

    expect(loadWalletPage).toHaveBeenCalled();
  });

  it("redirige vers /login quand l'utilisateur n'est pas connecté", async () => {
    renderApp('/transactions');
    expect(await screen.findByRole('button', { name: 'Se connecter' })).toBeInTheDocument();
  });

  it('affiche une erreur si les identifiants sont faux', async () => {
    const user = userEvent.setup();
    renderApp('/login');
    await user.type(screen.getByLabelText('Mot de passe'), 'mauvais');
    await user.click(screen.getByRole('button', { name: 'Se connecter' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('Identifiants incorrects');
  });

  it("connecte l'utilisateur et le renvoie vers la page demandée", async () => {
    const user = userEvent.setup();
    const { router } = renderApp('/transactions');
    await user.type(await screen.findByLabelText('Mot de passe'), 'demo1234');
    await user.click(screen.getByRole('button', { name: 'Se connecter' }));
    expect(await screen.findByRole('heading', { name: 'Mes opérations' })).toBeInTheDocument();
    expect(router.state.location.pathname).toBe('/transactions');
  });
});
