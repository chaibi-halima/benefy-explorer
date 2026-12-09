import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http, HttpResponse } from 'msw';
import { merchants } from '@/mocks/data';
import { server } from '@/mocks/server';
import { loginAsDemoUser, renderApp } from '@/test/render';
import { useAuthStore } from '@/features/auth/authStore';
import { useFavoritesStore } from './favoritesStore';

// Le Petit Bistrot : premier restaurant des mocks (données déterministes)
const bistrot = merchants.find((m) => m.id === 'm-restaurant-0');

describe('Page détail commerçant', () => {
  beforeEach(() => {
    loginAsDemoUser();
    useFavoritesStore.setState({ ids: [] });
  });

  it('affiche le commerçant et place le focus sur son nom', async () => {
    renderApp('/explorer/m-restaurant-0');

    const title = await screen.findByRole('heading', { level: 1, name: 'Le Petit Bistrot' });
    expect(title).toHaveFocus();
    expect(screen.getByText(new RegExp(bistrot?.address ?? 'adresse inconnue'))).toBeInTheDocument();
    const benefits = screen.getByRole('list', { name: 'Avantages acceptés' });
    expect(within(benefits).getByText('Repas')).toBeInTheDocument();
    expect(within(benefits).getByText('Cadeaux')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Retour à Explorer' })).toHaveAttribute('href', '/explorer');
  });

  it('permet de mettre le commerçant en favori depuis la page détail', async () => {
    const user = userEvent.setup();
    renderApp('/explorer/m-restaurant-0');

    const heart = await screen.findByRole('button', { name: 'Ajouter Le Petit Bistrot aux favoris' });
    await user.click(heart);

    expect(heart).toHaveAttribute('aria-pressed', 'true');
    expect(useFavoritesStore.getState().isFavorite('m-restaurant-0')).toBe(true);
  });

  it('affiche un écran dédié quand le commerçant n’existe pas', async () => {
    renderApp('/explorer/commercant-inconnu');

    const title = await screen.findByRole('heading', { level: 1, name: 'Commerçant introuvable' });
    expect(title).toHaveFocus();
    expect(screen.getByRole('link', { name: 'Retour à Explorer' })).toBeInTheDocument();
  });

  it('affiche une erreur avec un bouton Réessayer quand l’API échoue', async () => {
    server.use(
      http.get('/api/merchants/:id', () =>
        HttpResponse.json({ code: 'SERVER_ERROR', message: 'Erreur' }, { status: 500 }),
      ),
    );
    renderApp('/explorer/m-restaurant-0');

    const alert = await screen.findByRole('alert');
    expect(within(alert).getByRole('button', { name: 'Réessayer' })).toBeInTheDocument();
  });

  it('déconnecte l’utilisatrice et renvoie vers la connexion quand la session a expiré (401)', async () => {
    server.use(
      http.get('/api/merchants/:id', () =>
        HttpResponse.json({ code: 'UNAUTHORIZED', message: 'Session expirée' }, { status: 401 }),
      ),
    );
    renderApp('/explorer/m-restaurant-0');

    expect(await screen.findByRole('button', { name: 'Se connecter' })).toBeInTheDocument();
    expect(useAuthStore.getState().token).toBeNull();
  });
});
