import { expect, fn } from 'storybook/test';
import preview from '../../../.storybook/preview';
import { Select } from './Select';

const avantages = [
  { value: '', label: 'Tous' },
  { value: 'meal', label: 'Repas' },
  { value: 'gift', label: 'Cadeaux' },
  { value: 'mobility', label: 'Mobilité' },
];

const meta = preview.meta({
  component: Select,
  tags: ['ai-generated'],
  args: { label: 'Avantage accepté', value: '', options: avantages, onValueChange: fn() },
});

export const Defaut = meta.story({
  play: async ({ canvas, userEvent, args }) => {
    await userEvent.selectOptions(canvas.getByLabelText('Avantage accepté'), 'Cadeaux');
    // la valeur typée de l'option, pas son libellé
    await expect(args.onValueChange).toHaveBeenCalledWith('gift');
  },
});

export const AvecErreur = meta.story({
  args: { label: 'Vers', value: 'meal', error: 'Choisissez un solde différent de la source.' },
  play: async ({ canvas }) => {
    const select = canvas.getByLabelText('Vers');
    await expect(select).toHaveAttribute('aria-invalid', 'true');
    await expect(select).toHaveAccessibleDescription('Choisissez un solde différent de la source.');
  },
});

export const Desactive = meta.story({
  args: { disabled: true },
  play: async ({ canvas }) => {
    await expect(canvas.getByLabelText('Avantage accepté')).toBeDisabled();
  },
});
