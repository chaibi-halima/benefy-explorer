import '@testing-library/jest-dom';
import { resetMockData } from '@/mocks/data';
import { server } from '@/mocks/server';
import { useAuthStore } from '@/features/auth/authStore';
import { useToastStore } from '@/shared/ui/toastStore';
import { installIntersectionObserver, resetIntersectionObservers } from './intersectionObserver';

installIntersectionObserver();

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
