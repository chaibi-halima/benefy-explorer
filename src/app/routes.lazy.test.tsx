import { screen } from '@testing-library/react';
import { loginAsDemoUser, renderApp } from '@/test/render';

describe('Pages chargées à la demande (code splitting)', () => {
  beforeEach(() => loginAsDemoUser());

  it('affiche un indicateur pendant le chargement de la page, puis la page', async () => {
    renderApp('/explorer');

    // Arrivée directe (lien partagé, rechargement) : le code de la page n'est pas encore là
    expect(screen.getByRole('status')).toHaveTextContent('Chargement de la page…');

    expect(await screen.findByRole('heading', { level: 1, name: 'Explorer' })).toBeInTheDocument();
    expect(screen.queryByText('Chargement de la page…')).not.toBeInTheDocument();
  });
});
