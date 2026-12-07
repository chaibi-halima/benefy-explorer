import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect, fn } from 'storybook/test';
import { Button } from './Button';
import { EmptyState, ErrorState, Loader } from './States';

const meta = {
  component: ErrorState,
  tags: ['ai-generated'],
  args: { message: 'Impossible de charger vos soldes.', onRetry: fn() },
} satisfies Meta<typeof ErrorState>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Erreur: Story = {
  play: async ({ canvas, userEvent, args }) => {
    const alert = canvas.getByRole('alert');
    await expect(alert).toHaveTextContent('Impossible de charger vos soldes.');
    await userEvent.click(canvas.getByRole('button', { name: 'Réessayer' }));
    await expect(args.onRetry).toHaveBeenCalledTimes(1);
  },
};

export const ErreurSansReessai: Story = { args: { onRetry: undefined } };

export const Chargement: Story = {
  render: () => <Loader label="Recherche des commerçants…" />,
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('status')).toHaveTextContent('Recherche des commerçants…');
  },
};

export const Vide: Story = {
  render: () => (
    <EmptyState title="Aucun commerçant trouvé">
      <Button variant="secondary">Effacer les filtres</Button>
    </EmptyState>
  ),
};
