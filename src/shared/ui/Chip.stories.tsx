import { expect, fn } from 'storybook/test';
import preview from '../../../.storybook/preview';
import { Chip } from './Chip';

const meta = preview.meta({
  component: Chip,
  tags: ['ai-generated'],
  args: { children: 'Boulangeries', pressed: false, onClick: fn() },
});

export const NonActive = meta.story({
  play: async ({ canvas, userEvent, args }) => {
    const chip = canvas.getByRole('button', { name: 'Boulangeries' });
    await expect(chip).toHaveAttribute('aria-pressed', 'false');
    await userEvent.click(chip);
    await expect(args.onClick).toHaveBeenCalledTimes(1);
  },
});

export const Active = meta.story({
  args: { pressed: true },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('button', { name: 'Boulangeries' })).toHaveAttribute('aria-pressed', 'true');
  },
});

export const Desactive = meta.story({
  args: { children: 'Favoris uniquement', disabled: true },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('button', { name: 'Favoris uniquement' })).toBeDisabled();
  },
});
