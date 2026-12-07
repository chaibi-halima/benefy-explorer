import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect } from 'storybook/test';
import type { Transaction } from '@/api/types';
import { TransactionRow } from './TransactionRow';
import listStyles from './TransactionList.module.scss';

const debit: Transaction = {
  id: 't-2',
  benefit: 'meal',
  kind: 'debit',
  amount: 12.9,
  merchantName: 'Le Petit Bistrot',
  date: '2026-11-23T12:00:00Z',
};

const meta = {
  component: TransactionRow,
  tags: ['ai-generated'],
  args: { transaction: debit },
  // la ligne est un <li> : on la place dans la même liste que sur la page Opérations
  decorators: [
    (Story) => (
      <ul className={listStyles.list}>
        <Story />
      </ul>
    ),
  ],
} satisfies Meta<typeof TransactionRow>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Depense: Story = {
  play: async ({ canvas }) => {
    // le signe − est masqué aux lecteurs d'écran : c'est « Débit de » qui est lu
    await expect(canvas.getByRole('listitem')).toHaveTextContent(/Débit de/);
  },
};

export const Chargement: Story = {
  args: {
    transaction: { ...debit, id: 't-1', kind: 'credit', amount: 180, merchantName: 'Chargement employeur' },
  },
};

export const Mobilite: Story = {
  args: { transaction: { ...debit, id: 't-3', benefit: 'mobility', merchantName: 'Vélo Libre', amount: 3.31 } },
};
