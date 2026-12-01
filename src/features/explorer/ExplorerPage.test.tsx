import { act, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { loginAsDemoUser, renderApp } from '@/test/render';
import { merchantKeys } from './api';
import { useExplorerStore } from './explorerStore';
import { useFavoritesStore } from './favoritesStore';

describe('Explorer', () => {
  beforeEach(() => {
    loginAsDemoUser();
    useExplorerStore.getState().reset();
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

    it('précharge le détail au survol de la carte', async () => {
      const user = userEvent.setup();
      const { queryClient } = renderApp('/explorer');
      const link = await screen.findByRole('link', { name: 'Le Petit Bistrot' });
      expect(queryClient.getQueryState(merchantKeys.detail('m-restaurant-0'))).toBeUndefined();

      await user.hover(link);

      await waitFor(() =>
        expect(queryClient.getQueryState(merchantKeys.detail('m-restaurant-0'))?.status).toBe('success'),
      );
    });

    it('précharge aussi le détail quand le lien reçoit le focus au clavier', async () => {
      const { queryClient } = renderApp('/explorer');
      const link = await screen.findByRole('link', { name: 'Le Petit Bistrot' });

      act(() => link.focus());

      await waitFor(() =>
        expect(queryClient.getQueryState(merchantKeys.detail('m-restaurant-0'))?.status).toBe('success'),
      );
    });
  });

  it('affiche un état vide quand la recherche ne donne rien', async () => {
    const user = userEvent.setup();
    renderApp('/explorer');
    await user.type(await screen.findByRole('searchbox'), 'zzzz');
    expect(await screen.findByText('Aucun commerçant trouvé')).toBeInTheDocument();
  });
});
