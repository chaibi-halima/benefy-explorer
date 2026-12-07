import { expect, fn } from 'storybook/test';
import preview from '../../../.storybook/preview';
import { TextField } from './TextField';

const meta = preview.meta({
  component: TextField,
  tags: ['ai-generated'],
  args: { onChange: fn() },
});

export const Defaut = meta.story({
  args: { label: 'Adresse e-mail', type: 'email', autoComplete: 'email' },
  play: async ({ canvas, userEvent, args }) => {
    await userEvent.type(canvas.getByLabelText('Adresse e-mail'), 'camille@demo.fr');
    await expect(args.onChange).toHaveBeenCalled();
  },
});

export const AvecErreur = meta.story({
  args: {
    label: 'Montant',
    inputMode: 'decimal',
    suffix: '€',
    defaultValue: '500',
    error: 'Montant supérieur au solde disponible (142,50 €).',
  },
  play: async ({ canvas }) => {
    const input = canvas.getByLabelText('Montant');
    await expect(input).toHaveAttribute('aria-invalid', 'true');
    await expect(input).toHaveAccessibleDescription(/Montant supérieur au solde disponible/);
  },
});

export const AvecAide = meta.story({
  args: { label: 'Montant', suffix: '€', hint: 'Deux décimales au plus, par exemple 12,50.' },
});

export const RechercheLabelMasque = meta.story({
  args: {
    label: 'Rechercher un commerçant ou une ville',
    hideLabel: true,
    size: 'lg',
    type: 'search',
    placeholder: 'Rechercher un commerçant ou une ville…',
  },
  play: async ({ canvas }) => {
    // le label n'est pas affiché, mais il reste le nom accessible du champ
    await expect(canvas.getByRole('searchbox', { name: 'Rechercher un commerçant ou une ville' })).toBeVisible();
  },
});

export const Desactive = meta.story({
  args: { label: 'Adresse e-mail', defaultValue: 'camille@demo.fr', disabled: true },
  play: async ({ canvas }) => {
    await expect(canvas.getByLabelText('Adresse e-mail')).toBeDisabled();
  },
});
