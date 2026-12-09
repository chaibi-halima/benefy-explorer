import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { App } from './app/App';
// Police auto-hébergée (pas d'appel à Google Fonts) : sous-ensemble latin (suffisant pour le
// français) et seulement les graisses utilisées par les tokens
import '@fontsource/ubuntu/latin-400.css';
import '@fontsource/ubuntu/latin-700.css';
import './styles/global.scss';
import { configureApi } from '@/api/client';
import { parseEnv } from '@/app/env';

// Seul endroit qui lit import.meta.env : une configuration invalide arrête l'app ici, avec un message clair
const env = parseEnv(import.meta.env);
configureApi({ baseUrl: env.apiUrl });

async function enableMocking() {
  if (!env.useMocks) return;
  // Imports dynamiques : sans mocks, le code de MSW et les fausses données ne sont jamais téléchargés
  const [{ worker }, { persistMockData }] = await Promise.all([
    import('@/mocks/browser'),
    import('@/mocks/persistence'),
  ]);
  // En dev seulement : un transfert survit au rechargement. Le build (E2E, Docker) reste déterministe.
  if (import.meta.env.DEV) persistMockData(sessionStorage);
  await worker.start({ onUnhandledRequest: 'bypass', quiet: true });
}

enableMocking().then(() => {
  createRoot(document.getElementById('root')!).render(
    <StrictMode>
      <App reduxDevTools={import.meta.env.DEV} />
    </StrictMode>,
  );
});
