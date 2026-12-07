import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect } from 'storybook/test';
import { wallets } from '@/mocks/data';
import { BalanceCard } from './BalanceCard';

const [repas, cadeaux, mobilite] = wallets;

const meta = {
  component: BalanceCard,
  tags: ['ai-generated'],
  args: { wallet: repas },
} satisfies Meta<typeof BalanceCard>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Repas: Story = {
  play: async ({ canvas }) => {
    const card = canvas.getByRole('article', { name: 'Repas' });
    await expect(card).toHaveTextContent(/142,50/);
    await expect(card).toHaveTextContent(/Plafond : 25,00/);
  },
};

export const Cadeaux: Story = { args: { wallet: cadeaux } };

// ni plafond ni date d'expiration
export const Mobilite: Story = { args: { wallet: mobilite } };
