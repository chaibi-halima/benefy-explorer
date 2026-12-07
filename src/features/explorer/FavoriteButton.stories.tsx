import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect } from 'storybook/test';
import { FavoriteButton } from './FavoriteButton';
import { useFavoritesStore } from './favoritesStore';

const meta = {
  component: FavoriteButton,
  tags: ['ai-generated'],
  args: { merchantId: 'm-restaurant-0', merchantName: 'Le Petit Bistrot' },
  // le store est persisté (localStorage) : chaque story part d'aucun favori
  beforeEach: () => {
    useFavoritesStore.setState({ ids: [] });
  },
} satisfies Meta<typeof FavoriteButton>;

export default meta;
type Story = StoryObj<typeof meta>;

export const NonFavori: Story = {};

// story d'interaction : elle finit sur l'état favori, d'où une story séparée de NonFavori
export const AjoutAuxFavoris: Story = {
  play: async ({ canvas, userEvent }) => {
    const heart = canvas.getByRole('button', { name: 'Ajouter Le Petit Bistrot aux favoris' });
    await expect(heart).toHaveAttribute('aria-pressed', 'false');
    await userEvent.click(heart);
    await expect(heart).toHaveAttribute('aria-pressed', 'true');
  },
};

export const Favori: Story = {
  beforeEach: () => {
    useFavoritesStore.setState({ ids: ['m-restaurant-0'] });
  },
};
