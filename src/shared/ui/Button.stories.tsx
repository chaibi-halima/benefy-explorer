import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect, fn } from 'storybook/test';
import { Button } from './Button';

const meta = {
  component: Button,
  tags: ['ai-generated'],
  args: { onClick: fn() },
} satisfies Meta<typeof Button>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Primary: Story = {
  args: { children: 'Transférer' },
  play: async ({ canvas, userEvent, args }) => {
    await userEvent.click(canvas.getByRole('button', { name: 'Transférer' }));
    await expect(args.onClick).toHaveBeenCalledTimes(1);
  },
};

export const Secondary: Story = { args: { variant: 'secondary', children: 'Effacer les filtres' } };

export const Ghost: Story = { args: { variant: 'ghost', children: 'Réinitialiser' } };

export const Loading: Story = {
  args: { loading: true, children: 'Se connecter' },
  play: async ({ canvas }) => {
    const button = canvas.getByRole('button', { name: 'Se connecter' });
    await expect(button).toBeDisabled();
    await expect(button).toHaveAttribute('aria-busy', 'true');
  },
};

export const CssCheck: Story = {
  args: { children: 'Transférer' },
  play: async ({ canvas }) => {
    const button = canvas.getByRole('button', { name: 'Transférer' });
    // .primary utilise $color-primary-700 (#121a3e) : échoue si les styles Sass ne sont pas chargés
    await expect(getComputedStyle(button).backgroundColor).toBe('rgb(18, 26, 62)');
  },
};
