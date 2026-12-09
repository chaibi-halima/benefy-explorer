import { screen, within } from '@testing-library/react';
import type { UserEvent } from '@testing-library/user-event';
import userEvent from '@testing-library/user-event';
import { http, HttpResponse } from 'msw';
import { server } from '@/mocks/server';
import { loginAsDemoUser, renderApp } from '@/test/render';

describe('Page Accueil (portefeuille)', () => {
  beforeEach(loginAsDemoUser);

  it('affiche les trois soldes', async () => {
    renderApp('/');
    const repas = await screen.findByRole('article', { name: 'Repas' });
    expect(within(repas).getByText(/142,50/)).toBeInTheDocument();
    expect(screen.getByRole('article', { name: 'Cadeaux' })).toBeInTheDocument();
    expect(screen.getByRole('article', { name: 'Mobilité' })).toBeInTheDocument();
  });

  it("affiche une erreur puis permet de réessayer quand l'API échoue", async () => {
    let calls = 0;
    server.use(
      http.get('/api/wallets', () => {
        calls += 1;
        return calls === 1
          ? HttpResponse.json({ code: 'BOOM', message: 'boom' }, { status: 500 })
          : HttpResponse.json([{ benefit: 'meal', label: 'Repas', balance: 10, dailyLimit: 25, expiresAt: null }]);
      }),
    );
    const user = userEvent.setup();
    renderApp('/');

    // Le client ne retente pas en test (retry:false) → l'erreur s'affiche directement
    expect(await screen.findByText('Impossible de charger vos soldes.')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Réessayer' }));
    expect(await screen.findByRole('article', { name: 'Repas' })).toBeInTheDocument();
  });

  it('affiche une erreur quand la réponse ne respecte pas le contrat de l’API', async () => {
    // solde en texte au lieu d'un nombre : sans validation, l'écran afficherait « NaN € »
    server.use(
      http.get('/api/wallets', () =>
        HttpResponse.json([{ benefit: 'meal', label: 'Repas', balance: '142,50', dailyLimit: 25, expiresAt: null }]),
      ),
    );
    renderApp('/');

    expect(await screen.findByRole('alert')).toHaveTextContent('Impossible de charger vos soldes.');
    expect(screen.queryByRole('article', { name: 'Repas' })).not.toBeInTheDocument();
  });

  it('déconnecte automatiquement sur une 401', async () => {
    server.use(http.get('/api/wallets', () => HttpResponse.json({ code: 'UNAUTHORIZED', message: '' }, { status: 401 })));
    renderApp('/');
    expect(await screen.findByRole('button', { name: 'Se connecter' })).toBeInTheDocument();
  });
});

describe('Transfert entre soldes', () => {
  beforeEach(loginAsDemoUser);

  const balanceOf = (label: string) => screen.getByRole('article', { name: label });

  async function fillTransfer(user: UserEvent, { from, to, amount }: { from: string; to: string; amount: string }) {
    await screen.findByRole('article', { name: 'Repas' });
    await user.selectOptions(screen.getByLabelText('Depuis'), from);
    await user.selectOptions(screen.getByLabelText('Vers'), to);
    await user.clear(screen.getByLabelText('Montant'));
    await user.type(screen.getByLabelText('Montant'), amount);
    await user.click(screen.getByRole('button', { name: 'Transférer' }));
  }

  it('transfère un montant, met à jour les soldes et les dernières opérations', async () => {
    const user = userEvent.setup();
    renderApp('/');

    await fillTransfer(user, { from: 'Repas', to: 'Cadeaux', amount: '20' });

    expect(await screen.findByText(/Transfert de 20,00\s€ effectué/)).toBeInTheDocument();
    expect(within(balanceOf('Repas')).getByText(/122,50/)).toBeInTheDocument();
    expect(within(balanceOf('Cadeaux')).getByText(/100,00/)).toBeInTheDocument();
    // les opérations ont été invalidées puis rechargées
    expect(await screen.findByText('Transfert vers Cadeaux')).toBeInTheDocument();
  });

  it('affiche les nouveaux soldes avant la réponse du serveur (mise à jour optimiste)', async () => {
    let respond!: () => void;
    const serverAnswer = new Promise<void>((resolve) => (respond = resolve));
    server.use(
      http.post('/api/wallets/transfer', async () => {
        await serverAnswer;
        // pas de return : la requête continue vers le vrai handler du mock
      }),
    );
    const user = userEvent.setup();
    renderApp('/');

    await fillTransfer(user, { from: 'Repas', to: 'Cadeaux', amount: '12,50' });

    expect(within(balanceOf('Repas')).getByText(/130,00/)).toBeInTheDocument();
    expect(within(balanceOf('Cadeaux')).getByText(/92,50/)).toBeInTheDocument();

    respond();
    expect(await screen.findByText(/Transfert de 12,50\s€ effectué/)).toBeInTheDocument();
  });

  it('annule la mise à jour optimiste et affiche l’erreur du serveur sous le montant', async () => {
    server.use(
      http.post('/api/wallets/transfer', () =>
        HttpResponse.json(
          { code: 'INSUFFICIENT_FUNDS', message: 'Solde Repas insuffisant pour ce transfert.' },
          { status: 422 },
        ),
      ),
    );
    const user = userEvent.setup();
    renderApp('/');

    await fillTransfer(user, { from: 'Repas', to: 'Cadeaux', amount: '20' });

    expect(await screen.findByRole('alert')).toHaveTextContent('Solde Repas insuffisant pour ce transfert.');
    const amount = screen.getByLabelText('Montant');
    expect(amount).toHaveAttribute('aria-invalid', 'true');
    expect(amount).toHaveAccessibleDescription(/Solde Repas insuffisant/);
    // rollback : les soldes reviennent à leur valeur d'avant
    expect(within(balanceOf('Repas')).getByText(/142,50/)).toBeInTheDocument();
    expect(within(balanceOf('Cadeaux')).getByText(/80,00/)).toBeInTheDocument();
  });

  it('valide le formulaire avant tout appel au serveur', async () => {
    let calls = 0;
    server.use(
      http.post('/api/wallets/transfer', () => {
        calls += 1;
      }),
    );
    const user = userEvent.setup();
    renderApp('/');

    await fillTransfer(user, { from: 'Repas', to: 'Cadeaux', amount: '200' });
    const amount = screen.getByLabelText('Montant');
    expect(amount).toHaveAttribute('aria-invalid', 'true');
    expect(amount).toHaveAccessibleDescription(/supérieur au solde disponible/);

    await fillTransfer(user, { from: 'Repas', to: 'Repas', amount: '10' });
    expect(screen.getByLabelText('Vers')).toHaveAccessibleDescription('Choisissez un solde différent de la source.');

    await fillTransfer(user, { from: 'Repas', to: 'Cadeaux', amount: 'abc' });
    expect(screen.getByLabelText('Montant')).toHaveAccessibleDescription('Saisissez un montant positif, par exemple 12,50.');

    expect(calls).toBe(0);
  });
});

describe('Transfert entre soldes : erreurs globales', () => {
  beforeEach(loginAsDemoUser);

  const notifications = () => screen.getByRole('region', { name: 'Notifications' });

  async function submitTransfer(amount = '20') {
    const user = userEvent.setup();
    renderApp('/');
    await screen.findByRole('article', { name: 'Repas' });
    await user.type(screen.getByLabelText('Montant'), amount);
    await user.click(screen.getByRole('button', { name: 'Transférer' }));
    return user;
  }

  it('affiche un toast sur une erreur serveur, sans marquer le montant invalide', async () => {
    server.use(
      http.post('/api/wallets/transfer', () =>
        HttpResponse.json({ code: 'INTERNAL', message: 'Erreur interne' }, { status: 500 }),
      ),
    );
    await submitTransfer();

    expect(await within(notifications()).findByText('Le transfert a échoué. Réessayez.')).toBeInTheDocument();
    expect(screen.getByLabelText('Montant')).not.toHaveAttribute('aria-invalid');
    // le rollback de la mise à jour optimiste a bien eu lieu
    expect(within(screen.getByRole('article', { name: 'Repas' })).getByText(/142,50/)).toBeInTheDocument();
  });

  it('affiche un toast quand le réseau est coupé', async () => {
    server.use(http.post('/api/wallets/transfer', () => HttpResponse.error()));
    await submitTransfer();

    expect(await within(notifications()).findByText('Le transfert a échoué. Réessayez.')).toBeInTheDocument();
  });

  it('se ferme avec son bouton', async () => {
    server.use(http.post('/api/wallets/transfer', () => HttpResponse.error()));
    const user = await submitTransfer();
    await within(notifications()).findByText('Le transfert a échoué. Réessayez.');

    await user.click(screen.getByRole('button', { name: 'Fermer la notification' }));
    expect(notifications()).toBeEmptyDOMElement();
  });

  it('n’affiche pas de toast pour un refus métier (422), déjà affiché sur le champ', async () => {
    server.use(
      http.post('/api/wallets/transfer', () =>
        HttpResponse.json({ code: 'INSUFFICIENT_FUNDS', message: 'Solde Repas insuffisant.' }, { status: 422 }),
      ),
    );
    await submitTransfer();

    expect(await screen.findByRole('alert')).toHaveTextContent('Solde Repas insuffisant.');
    expect(notifications()).toBeEmptyDOMElement();
  });

  it('déconnecte sur une 401 pendant le transfert', async () => {
    server.use(
      http.post('/api/wallets/transfer', () =>
        HttpResponse.json({ code: 'UNAUTHORIZED', message: 'Session expirée' }, { status: 401 }),
      ),
    );
    await submitTransfer();

    expect(await screen.findByRole('button', { name: 'Se connecter' })).toBeInTheDocument();
  });
});

describe('Transfert entre soldes : guidage de la saisie', () => {
  beforeEach(loginAsDemoUser);

  async function renderForm() {
    const user = userEvent.setup();
    renderApp('/');
    await screen.findByRole('article', { name: 'Repas' });
    return user;
  }

  it('place le focus sur le premier champ en erreur à la soumission', async () => {
    const user = await renderForm();

    await user.selectOptions(screen.getByLabelText('Vers'), 'Repas');
    await user.type(screen.getByLabelText('Montant'), 'abc');
    await user.click(screen.getByRole('button', { name: 'Transférer' }));
    expect(screen.getByLabelText('Vers')).toHaveFocus();

    await user.selectOptions(screen.getByLabelText('Vers'), 'Cadeaux');
    await user.click(screen.getByRole('button', { name: 'Transférer' }));
    expect(screen.getByLabelText('Montant')).toHaveFocus();
  });

  it('valide un champ dès qu’on le quitte, puis à chaque frappe', async () => {
    const user = await renderForm();
    const amount = screen.getByLabelText('Montant');

    await user.click(amount);
    await user.tab();
    expect(amount).toHaveAccessibleDescription('Saisissez un montant positif, par exemple 12,50.');

    await user.type(amount, '12');
    expect(amount).not.toHaveAttribute('aria-invalid');
  });

  it('revalide le montant quand la source change', async () => {
    const user = await renderForm();
    const amount = screen.getByLabelText('Montant');

    await user.type(amount, '100');
    await user.tab();
    expect(amount).not.toHaveAttribute('aria-invalid');

    // Cadeaux : 80,00 €
    await user.selectOptions(screen.getByLabelText('Depuis'), 'Cadeaux');
    await user.selectOptions(screen.getByLabelText('Vers'), 'Repas');
    expect(amount).toHaveAccessibleDescription(/supérieur au solde disponible \(80,00\s€\)/);
  });

  it('place le focus sur le montant quand le serveur le refuse', async () => {
    server.use(
      http.post('/api/wallets/transfer', () =>
        HttpResponse.json(
          { code: 'INSUFFICIENT_FUNDS', message: 'Solde Repas insuffisant pour ce transfert.' },
          { status: 422 },
        ),
      ),
    );
    const user = await renderForm();

    await user.type(screen.getByLabelText('Montant'), '20');
    await user.click(screen.getByRole('button', { name: 'Transférer' }));

    expect(await screen.findByRole('alert')).toHaveTextContent('Solde Repas insuffisant');
    expect(screen.getByLabelText('Montant')).toHaveFocus();
  });
});
