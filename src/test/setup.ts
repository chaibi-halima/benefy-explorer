import '@testing-library/jest-dom';
import { configure } from '@testing-library/react';
import { resetMockData } from '@/mocks/data';
import { server } from '@/mocks/server';
import { useAuthStore } from '@/features/auth/authStore';
import { useToastStore } from '@/shared/ui/toastStore';
import { installIntersectionObserver, resetIntersectionObservers } from './intersectionObserver';

installIntersectionObserver();

// `findBy…` / `waitFor` attendent 3 s au lieu de 1 s. Depuis PERF-1, une page arrive en deux temps (son chunk,
// puis ses données) : le premier test d'un fichier paie le chargement du module, mesuré à ~600-700 ms avec la
// couverture, et dépassait parfois 1 s quand la suite complète tourne en parallèle. Le délai n'est qu'un
// plafond : un test qui passe n'attend pas plus longtemps ; seul un test en échec met 3 s à le dire.
configure({ asyncUtilTimeout: 3000 });

beforeAll(() => server.listen({ onUnhandledRequest: 'error' }));
afterEach(() => {
  server.resetHandlers();
  resetMockData();
  resetIntersectionObservers();
  localStorage.clear();
  useAuthStore.setState({ token: null, user: null });
  useToastStore.setState({ toasts: [] });
});
afterAll(() => server.close());
