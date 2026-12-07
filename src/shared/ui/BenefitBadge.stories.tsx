import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect } from 'storybook/test';
import { BenefitBadge } from './BenefitBadge';

const meta = {
  component: BenefitBadge,
  tags: ['ai-generated'],
} satisfies Meta<typeof BenefitBadge>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Repas: Story = {
  args: { benefit: 'meal' },
  play: async ({ canvas }) => {
    // le type d'avantage est traduit en libellé français
    await expect(canvas.getByText('Repas')).toBeVisible();
  },
};

export const Cadeaux: Story = { args: { benefit: 'gift' } };

export const Mobilite: Story = { args: { benefit: 'mobility' } };
