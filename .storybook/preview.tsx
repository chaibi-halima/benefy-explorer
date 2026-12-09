import { definePreview } from '@storybook/react-vite'
import addonA11y from '@storybook/addon-a11y';
import addonDocs from '@storybook/addon-docs';
import { QueryClientProvider } from '@tanstack/react-query';
import { Provider } from 'react-redux';
import { MemoryRouter } from 'react-router-dom';
// mêmes imports globaux que src/main.tsx : police auto-hébergée et styles globaux
import '@fontsource/ubuntu/latin-400.css';
import '@fontsource/ubuntu/latin-700.css';
import '../src/styles/global.scss';
import { createQueryClient } from '../src/app/queryClient';
import { makeStore } from '../src/app/store';

export default definePreview({
  addons: [addonA11y(), addonDocs()],
  decorators: [
    // Composants qui utilisent React Query (mutation), Redux / RTK Query (préchargement du détail
    // commerçant) et React Router (Link). Un QueryClient et un store neufs par story : pas de cache partagé.
    (Story) => (
      <QueryClientProvider client={createQueryClient({ retry: false })}>
        <Provider store={makeStore()}>
          <MemoryRouter>
            <Story />
          </MemoryRouter>
        </Provider>
      </QueryClientProvider>
    ),
  ],
  parameters: {
    controls: {
      matchers: {
       color: /(background|color)$/i,
       date: /Date$/i,
      },
    },
  },
});