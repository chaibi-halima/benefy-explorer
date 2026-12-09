import { useToastStore } from './toastStore';

describe('toastStore', () => {
  it('n’empile pas deux fois le même message (deux clics sur un bouton en échec)', () => {
    const { show } = useToastStore.getState();
    show('Le transfert a échoué. Réessayez.');
    show('Le transfert a échoué. Réessayez.');
    show('Connexion perdue.');

    expect(useToastStore.getState().toasts.map((t) => t.message)).toEqual([
      'Le transfert a échoué. Réessayez.',
      'Connexion perdue.',
    ]);
  });

  it('retire un message par son identifiant', () => {
    const { show } = useToastStore.getState();
    show('A');
    show('B');
    const [first] = useToastStore.getState().toasts;
    useToastStore.getState().dismiss(first!.id);

    expect(useToastStore.getState().toasts.map((t) => t.message)).toEqual(['B']);
  });
});
