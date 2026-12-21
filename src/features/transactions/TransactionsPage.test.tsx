import { act, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http, HttpResponse } from 'msw';
import { server } from '@/mocks/server';
import { triggerIntersection } from '@/test/intersectionObserver';
import { loginAsDemoUser, renderApp } from '@/test/render';

const rows = () => within(screen.getByRole('list', { name: 'Opérations' })).getAllByRole('listitem');

describe('Page Opérations', () => {
  beforeEach(loginAsDemoUser);

  it('charge la suite des opérations en arrivant en bas de la liste', async () => {
    renderApp('/transactions');
    expect(await screen.findByText('64 opérations · 10 affichées')).toBeInTheDocument();
    expect(rows()).toHaveLength(10);

    act(() => triggerIntersection());

    expect(await screen.findByText('64 opérations · 20 affichées')).toBeInTheDocument();
    expect(rows()).toHaveLength(20);
  });

  it('permet de charger la suite avec un bouton (clavier, lecteur d’écran)', async () => {
    const user = userEvent.setup();
    renderApp('/transactions');
    await screen.findByText('64 opérations · 10 affichées');

    const loadMore = screen.getByRole('button', { name: 'Charger plus d’opérations' });
    loadMore.focus();
    await user.keyboard('{Enter}');

    expect(await screen.findByText('64 opérations · 20 affichées')).toBeInTheDocument();
    // le bouton n'a pas été démonté pendant le chargement : le focus clavier n'est pas perdu
    expect(loadMore).toHaveFocus();
  });

  it('indique la fin de la liste quand tout est chargé', async () => {
    renderApp('/transactions?kind=credit');

    expect(await screen.findByText('8 opérations')).toBeInTheDocument();
    expect(rows()).toHaveLength(8);
    expect(screen.getByText('Toutes les opérations sont affichées')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Charger plus d’opérations' })).not.toBeInTheDocument();
  });

  it('garde les opérations déjà chargées si la page suivante échoue, et permet de réessayer', async () => {
    const user = userEvent.setup();
    server.use(
      http.get('/api/transactions', ({ request }) => {
        if (new URL(request.url).searchParams.get('page') === '2') {
          return HttpResponse.json({ code: 'SERVER_ERROR', message: 'Erreur' }, { status: 500 });
        }
        // sinon : on laisse répondre le handler par défaut
      }),
    );
    renderApp('/transactions');
    await screen.findByText('64 opérations · 10 affichées');

    act(() => triggerIntersection());

    expect(await screen.findByRole('alert')).toHaveTextContent('Impossible de charger la suite des opérations.');
    expect(rows()).toHaveLength(10);

    server.resetHandlers();
    await user.click(screen.getByRole('button', { name: 'Réessayer' }));
    expect(await screen.findByText('64 opérations · 20 affichées')).toBeInTheDocument();
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  });

  it("filtre par type et synchronise l'URL", async () => {
    const user = userEvent.setup();
    const { router } = renderApp('/transactions');
    await screen.findByText(/64 opérations/);

    await user.selectOptions(screen.getByLabelText('Type'), 'credit');

    await waitFor(() => expect(router.state.location.search).toBe('?kind=credit'));
    expect(await screen.findByText(/8 opérations/)).toBeInTheDocument();
    expect(screen.getAllByText('Chargement employeur').length).toBeGreaterThan(0);
  });

  it('réinitialise les filtres et vide l’URL', async () => {
    const user = userEvent.setup();
    const { router } = renderApp('/transactions?kind=credit&benefit=meal');
    await screen.findByText(/^\d+ opérations?/);

    await user.click(screen.getByRole('button', { name: 'Réinitialiser' }));

    await waitFor(() => expect(router.state.location.search).toBe(''));
    expect(screen.getByLabelText('Type')).toHaveValue('');
    expect(screen.getByLabelText('Avantage')).toHaveValue('');
    expect(await screen.findByText('64 opérations · 10 affichées')).toBeInTheDocument();
  });

  it('propose d’effacer les filtres quand aucune opération ne correspond', async () => {
    const user = userEvent.setup();
    // liste vide dès qu'un filtre est présent ; sans filtre, le handler par défaut répond
    server.use(
      http.get('/api/transactions', ({ request }) => {
        const params = new URL(request.url).searchParams;
        if (params.has('kind') || params.has('benefit')) {
          return HttpResponse.json({ items: [], page: 1, pageSize: 10, total: 0 });
        }
      }),
    );
    const { router } = renderApp('/transactions?kind=credit');
    await screen.findByText('Aucune opération ne correspond à ces filtres');

    await user.click(screen.getByRole('button', { name: 'Effacer les filtres' }));

    await waitFor(() => expect(router.state.location.search).toBe(''));
    expect(await screen.findByText('64 opérations · 10 affichées')).toBeInTheDocument();
  });

  it('replace le focus sur « Réinitialiser » quand « Effacer les filtres » disparaît', async () => {
    const user = userEvent.setup();
    server.use(
      http.get('/api/transactions', ({ request }) => {
        if (new URL(request.url).searchParams.has('kind')) {
          return HttpResponse.json({ items: [], page: 1, pageSize: 10, total: 0 });
        }
      }),
    );
    renderApp('/transactions?kind=credit');
    const clear = await screen.findByRole('button', { name: 'Effacer les filtres' });
    clear.focus();

    await user.keyboard('{Enter}');

    expect(await screen.findByText('64 opérations · 10 affichées')).toBeInTheDocument();
    expect(clear).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Réinitialiser' })).toHaveFocus();
  });

  it('ignore un filtre inconnu dans l’URL (lien modifié ou périmé)', async () => {
    renderApp('/transactions?kind=remboursement&benefit=cantine');

    // la requête part sans filtre : toutes les opérations, et l'écran dit la même chose
    expect(await screen.findByText('64 opérations · 10 affichées')).toBeInTheDocument();
    expect(screen.getByLabelText('Type')).toHaveValue('');
    expect(screen.getByLabelText('Avantage')).toHaveValue('');
  });

  it('sans filtre actif, la liste vide ne propose pas d’effacer les filtres', async () => {
    server.use(
      http.get('/api/transactions', () => HttpResponse.json({ items: [], page: 1, pageSize: 10, total: 0 })),
    );
    renderApp('/transactions');

    expect(await screen.findByText('Aucune opération pour l’instant')).toBeInTheDocument();
    expect(screen.queryByText('Aucune opération ne correspond à ces filtres')).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Effacer les filtres' })).not.toBeInTheDocument();
  });
});
