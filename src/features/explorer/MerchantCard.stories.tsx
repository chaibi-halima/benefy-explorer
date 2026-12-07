import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect } from 'storybook/test';
import { merchants } from '@/mocks/data';
import { useFavoritesStore } from './favoritesStore';
import { MerchantCard } from './MerchantCard';

// Le Petit Bistrot : premier restaurant des mocks déterministes
const bistrot = merchants.find((m) => m.id === 'm-restaurant-0') ?? merchants[0];

const meta = {
  component: MerchantCard,
  tags: ['ai-generated'],
  args: { merchant: bistrot },
  beforeEach: () => {
    useFavoritesStore.setState({ ids: [] });
  },
} satisfies Meta<typeof MerchantCard>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Commercant: Story = {
  play: async ({ canvas }) => {
    // toute la carte mène à la page détail (lien étendu sur le nom)
    await expect(canvas.getByRole('link', { name: 'Le Petit Bistrot' })).toHaveAttribute(
      'href',
      '/explorer/m-restaurant-0',
    );
  },
};

export const AvecRemise: Story = {
  args: { merchant: { ...bistrot, discount: 20 } },
};

export const Favori: Story = {
  beforeEach: () => {
    useFavoritesStore.setState({ ids: [bistrot.id] });
  },
};
