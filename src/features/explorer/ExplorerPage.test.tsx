import { act, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { loginAsDemoUser, renderApp } from '@/test/render';
import { server } from '@/mocks/server';
import { useFavoritesStore } from './favoritesStore';

const afterEachCleanups: Array<() => void> = [];
afterEach(() => afterEachCleanups.splice(0).forEach((cleanup) => cleanup()));

describe('Explorer', () => {
  beforeEach(() => {
    loginAsDemoUser();
  });

  it('liste les commerçants triés par distance', async () => {
    renderApp('/explorer');
    const list = await screen.findByRole('list', { name: 'Commerçants' });
    expect(within(list).getAllByRole('article').length).toBe(23);
  });

  it('filtre par catégorie via les chips', async () => {
    const user = userEvent.setup();
    renderApp('/explorer');
    await screen.findByText('23 résultats');

    const chip = screen.getByRole('button', { name: 'Boulangeries' });
    await user.click(chip);

    expect(chip).toHaveAttribute('aria-pressed', 'true');
    expect(await screen.findByText('3 résultats')).toBeInTheDocument();
  });

  describe('favoris', () => {
    beforeEach(() => {
      useFavoritesStore.setState({ ids: [] });
    });

    it('met un commerçant en favori avec le bouton cœur', async () => {
      const user = userEvent.setup();
      renderApp('/explorer');

      const heart = await screen.findByRole('button', { name: 'Ajouter Le Petit Bistrot aux favoris' });
      expect(heart).toHaveAttribute('aria-pressed', 'false');

      await user.click(heart);
      expect(heart).toHaveAttribute('aria-pressed', 'true');

      await user.click(heart);
      expect(heart).toHaveAttribute('aria-pressed', 'false');
    });

    it('filtre sur les favoris uniquement', async () => {
      const user = userEvent.setup();
      renderApp('/explorer');
      await screen.findByText('23 résultats');

      await user.click(screen.getByRole('button', { name: 'Ajouter Le Petit Bistrot aux favoris' }));
      await user.click(screen.getByRole('button', { name: 'Ajouter Sushi Kan aux favoris' }));

      const toggle = screen.getByRole('button', { name: 'Favoris uniquement' });
      await user.click(toggle);

      expect(toggle).toHaveAttribute('aria-pressed', 'true');
      expect(screen.getByText('2 résultats')).toBeInTheDocument();
      const list = screen.getByRole('list', { name: 'Commerçants' });
      expect(within(list).getByRole('article', { name: 'Le Petit Bistrot' })).toBeInTheDocument();
      expect(within(list).getByRole('article', { name: 'Sushi Kan' })).toBeInTheDocument();
    });

    it('garde le focus sur un contrôle visible quand on retire un favori en mode « Favoris uniquement »', async () => {
      const user = userEvent.setup();
      renderApp('/explorer');
      await screen.findByText('23 résultats');

      // tri par distance : Sushi Kan (1,3 km) puis Le Petit Bistrot (1,4 km)
      await user.click(screen.getByRole('button', { name: 'Ajouter Sushi Kan aux favoris' }));
      await user.click(screen.getByRole('button', { name: 'Ajouter Le Petit Bistrot aux favoris' }));
      await user.click(screen.getByRole('button', { name: 'Favoris uniquement' }));

      // retirer la première carte → le focus passe au cœur de la carte suivante
      await user.click(screen.getByRole('button', { name: 'Ajouter Sushi Kan aux favoris' }));
      expect(screen.getByRole('button', { name: 'Ajouter Le Petit Bistrot aux favoris' })).toHaveFocus();

      // retirer la dernière carte → le focus revient sur la bascule du filtre
      await user.keyboard(' ');
      expect(screen.getByRole('button', { name: 'Favoris uniquement' })).toHaveFocus();
    });

    it("affiche un état vide dédié quand il n'y a aucun favori", async () => {
      const user = userEvent.setup();
      renderApp('/explorer');
      await screen.findByText('23 résultats');

      await user.click(screen.getByRole('button', { name: 'Favoris uniquement' }));

      expect(screen.getByText('Aucun favori pour l’instant')).toBeInTheDocument();
    });

    it('propose d’effacer les autres filtres en gardant les favoris quand ils sont exclus', async () => {
      const user = userEvent.setup();
      renderApp('/explorer');
      await screen.findByText('23 résultats');

      await user.click(screen.getByRole('button', { name: 'Ajouter Le Petit Bistrot aux favoris' }));
      const favoritesToggle = screen.getByRole('button', { name: 'Favoris uniquement' });
      await user.click(favoritesToggle);
      // Le Petit Bistrot est un restaurant : la catégorie Boulangeries l'exclut
      await user.click(screen.getByRole('button', { name: 'Boulangeries' }));

      expect(await screen.findByText('Aucun favori ne correspond à ces filtres')).toBeInTheDocument();
      await user.click(screen.getByRole('button', { name: 'Effacer les autres filtres' }));

      expect(favoritesToggle).toHaveAttribute('aria-pressed', 'true');
      expect(screen.getByRole('button', { name: 'Boulangeries' })).toHaveAttribute('aria-pressed', 'false');
      expect(await screen.findByText('1 résultat')).toBeInTheDocument();
      expect(screen.getByRole('article', { name: 'Le Petit Bistrot' })).toBeInTheDocument();
    });

    // cible : le filtre qui reste actif (et pas « Réinitialiser », qui effacerait aussi les favoris)
    it('replace le focus sur « Favoris uniquement » après « Effacer les autres filtres »', async () => {
      const user = userEvent.setup();
      renderApp('/explorer');
      await screen.findByText('23 résultats');
      await user.click(screen.getByRole('button', { name: 'Ajouter Le Petit Bistrot aux favoris' }));
      await user.click(screen.getByRole('button', { name: 'Favoris uniquement' }));
      await user.click(screen.getByRole('button', { name: 'Boulangeries' }));

      const clear = await screen.findByRole('button', { name: 'Effacer les autres filtres' });
      clear.focus();
      await user.keyboard('{Enter}');

      expect(await screen.findByText('1 résultat')).toBeInTheDocument();
      expect(clear).not.toBeInTheDocument();
      expect(screen.getByRole('button', { name: 'Favoris uniquement' })).toHaveFocus();
    });

    it('affiche l’état vide des favoris quand les favoris enregistrés n’existent plus', async () => {
      useFavoritesStore.setState({ ids: ['commercant-supprime'] });
      const user = userEvent.setup();
      renderApp('/explorer');
      await screen.findByText('23 résultats');

      await user.click(screen.getByRole('button', { name: 'Favoris uniquement' }));

      expect(screen.getByText('Aucun favori pour l’instant')).toBeInTheDocument();
    });
  });

  describe('accès à la page détail', () => {
    it('ouvre la page détail en cliquant sur le nom du commerçant', async () => {
      const user = userEvent.setup();
      renderApp('/explorer');

      await user.click(await screen.findByRole('link', { name: 'Le Petit Bistrot' }));

      expect(await screen.findByRole('heading', { level: 1, name: 'Le Petit Bistrot' })).toBeInTheDocument();
    });

    // On observe le réseau, pas le cache : le test ne dépend pas de la bibliothèque qui précharge
    // (React Query, puis RTK Query depuis le bonus ARCH-1).
    function recordDetailRequests() {
      const urls: string[] = [];
      const listener = ({ request }: { request: Request }) => {
        if (new URL(request.url).pathname === '/api/merchants/m-restaurant-0') urls.push(request.url);
      };
      server.events.on('request:start', listener);
      afterEachCleanups.push(() => server.events.removeListener('request:start', listener));
      return urls;
    }

    it('précharge le détail au survol de la carte, une seule fois tant que la donnée est fraîche', async () => {
      const user = userEvent.setup();
      renderApp('/explorer');
      const link = await screen.findByRole('link', { name: 'Le Petit Bistrot' });
      const requests = recordDetailRequests();

      await user.hover(link);
      await waitFor(() => expect(requests).toHaveLength(1));

      await user.unhover(link);
      await user.hover(link);
      await user.click(link);

      expect(await screen.findByRole('heading', { level: 1, name: 'Le Petit Bistrot' })).toBeInTheDocument();
      expect(requests).toHaveLength(1);
    });

    it('précharge aussi le détail quand le lien reçoit le focus au clavier', async () => {
      renderApp('/explorer');
      const link = await screen.findByRole('link', { name: 'Le Petit Bistrot' });
      const requests = recordDetailRequests();

      act(() => link.focus());

      await waitFor(() => expect(requests).toHaveLength(1));
    });
  });

  it('affiche un état vide quand la recherche ne donne rien', async () => {
    const user = userEvent.setup();
    renderApp('/explorer');
    await user.type(await screen.findByRole('searchbox'), 'zzzz');
    expect(await screen.findByText('Aucun commerçant trouvé')).toBeInTheDocument();
  });

  it('replace le focus sur « Réinitialiser » quand « Effacer les filtres » disparaît', async () => {
    const user = userEvent.setup();
    renderApp('/explorer');
    await user.type(await screen.findByRole('searchbox'), 'zzzz');

    const clear = await screen.findByRole('button', { name: 'Effacer les filtres' });
    clear.focus();
    await user.keyboard('{Enter}');

    expect(await screen.findByText('23 résultats')).toBeInTheDocument();
    expect(clear).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Réinitialiser' })).toHaveFocus();
  });
});
