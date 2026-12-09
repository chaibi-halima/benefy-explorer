import { act, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Toaster } from './Toaster';
import { useToastStore } from './toastStore';

describe('Toaster', () => {
  it('a une zone d’annonce présente avant tout message, pour que les lecteurs d’écran le lisent', () => {
    render(<Toaster />);
    const region = screen.getByRole('region', { name: 'Notifications' });
    expect(region).toHaveAttribute('aria-live', 'assertive');
    expect(region).toBeEmptyDOMElement();
  });

  it('affiche les messages et les retire un par un, sans délai automatique', async () => {
    const user = userEvent.setup();
    render(<Toaster />);

    act(() => {
      useToastStore.getState().show('Le transfert a échoué. Réessayez.');
      useToastStore.getState().show('Connexion perdue.');
    });
    expect(screen.getByText('Le transfert a échoué. Réessayez.')).toBeInTheDocument();
    expect(screen.getByText('Connexion perdue.')).toBeInTheDocument();

    const [first] = screen.getAllByRole('button', { name: 'Fermer la notification' });
    await user.click(first!);
    expect(screen.queryByText('Le transfert a échoué. Réessayez.')).not.toBeInTheDocument();
    expect(screen.getByText('Connexion perdue.')).toBeInTheDocument();
  });
});
