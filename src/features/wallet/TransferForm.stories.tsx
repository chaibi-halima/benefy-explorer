import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect } from 'storybook/test';
import { wallets } from '@/mocks/data';
import { TransferForm } from './TransferForm';

const meta = {
  component: TransferForm,
  tags: ['ai-generated'],
  args: { wallets },
} satisfies Meta<typeof TransferForm>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Formulaire: Story = {};

// La validation côté client bloque l'envoi : aucune requête n'est faite.
export const MontantSuperieurAuSolde: Story = {
  play: async ({ canvas, userEvent }) => {
    await userEvent.type(canvas.getByLabelText('Montant'), '200');
    await userEvent.click(canvas.getByRole('button', { name: 'Transférer' }));

    const amount = canvas.getByLabelText('Montant');
    await expect(amount).toHaveAttribute('aria-invalid', 'true');
    // Intl insère une espace insécable fine avant « € » : \s la couvre
    await expect(amount).toHaveAccessibleDescription(/Montant supérieur au solde disponible \(142,50\s€\)/);
  },
};

export const MemeSolde: Story = {
  play: async ({ canvas, userEvent }) => {
    await userEvent.selectOptions(canvas.getByLabelText('Vers'), 'Repas');
    await userEvent.type(canvas.getByLabelText('Montant'), '10');
    await userEvent.click(canvas.getByRole('button', { name: 'Transférer' }));

    await expect(canvas.getByLabelText('Vers')).toHaveAccessibleDescription(
      'Choisissez un solde différent de la source.',
    );
  },
};
