import '@testing-library/jest-dom';
import { server } from '@/mocks/server';
import { useAuthStore } from '@/features/auth/authStore';
import { installIntersectionObserver, resetIntersectionObservers } from './intersectionObserver';

installIntersectionObserver();

beforeAll(() => server.listen({ onUnhandledRequest: 'error' }));
afterEach(() => {
  server.resetHandlers();
  resetIntersectionObservers();
  localStorage.clear();
  useAuthStore.setState({ token: null, user: null });
});
afterAll(() => server.close());
