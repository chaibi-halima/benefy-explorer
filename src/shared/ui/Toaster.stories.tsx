import { expect } from 'storybook/test';
import preview from '../../../.storybook/preview';
import { Toaster } from './Toaster';
import { useToastStore } from './toastStore';

const meta = preview.meta({
  component: Toaster,
  beforeEach: () => {
    useToastStore.setState({ toasts: [] });
  },
});

const showToasts = (...messages: string[]) => () => {
  messages.forEach((m) => useToastStore.getState().show(m));
};

// Zone vide mais présente : c'est ce qui permet aux lecteurs d'écran d'annoncer le premier message.
export const Vide = meta.story({
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('region', { name: 'Notifications' })).toBeEmptyDOMElement();
  },
});

export const UnMessage = meta.story({
  beforeEach: showToasts('Le transfert a échoué. Réessayez.'),
});

export const PlusieursMessages = meta.story({
  beforeEach: showToasts('Le transfert a échoué. Réessayez.', 'L’opération a échoué. Réessayez.'),
});

export const Fermeture = meta.story({
  beforeEach: showToasts('Le transfert a échoué. Réessayez.'),
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole('button', { name: 'Fermer la notification' }));
    await expect(canvas.getByRole('region', { name: 'Notifications' })).toBeEmptyDOMElement();
  },
});
