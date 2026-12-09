import { expect } from 'storybook/test';
import preview from '../../.storybook/preview';
import { RouteErrorPage } from './RouteErrorPage';

const meta = preview.meta({
  component: RouteErrorPage,
});

// Dans le Layout : la page qui a planté est remplacée, l'en-tête et la navigation restent.
export const DansLaPage = meta.story({
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('heading', { level: 1, name: 'Une erreur inattendue est survenue' })).toHaveFocus();
    await expect(canvas.getByRole('link', { name: 'Retour à l’accueil' })).toHaveAttribute('href', '/');
  },
});

// Boundary racine (hors Layout) : la page fournit elle-même le repère <main>.
export const PleinEcran = meta.story({
  args: { standalone: true },
  // la page occupe tout l'écran : sans la marge que Storybook ajoute autour des stories
  parameters: { layout: 'fullscreen' },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('main')).toBeInTheDocument();
  },
});
