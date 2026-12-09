import { ApiError } from '@/api/client';
import { createQueryClient } from './queryClient';

/** La règle de nouvelle tentative des requêtes, telle que configurée en production. */
function retryRule() {
  const { retry } = createQueryClient().getDefaultOptions().queries ?? {};
  if (typeof retry !== 'function') throw new Error('retry doit être une fonction');
  return (failureCount: number, error: Error) => retry(failureCount, error);
}

describe('createQueryClient : nouvelles tentatives', () => {
  it('retente une erreur serveur ou réseau, deux fois au plus', () => {
    const shouldRetry = retryRule();
    for (const error of [new ApiError(503, 'UNAVAILABLE', ''), new TypeError('Failed to fetch')]) {
      expect(shouldRetry(0, error)).toBe(true);
      expect(shouldRetry(1, error)).toBe(true);
      expect(shouldRetry(2, error)).toBe(false);
    }
  });

  it.each([401, 404, 422])('ne retente pas une erreur %i : la même requête échouerait encore', (status) => {
    expect(retryRule()(0, new ApiError(status, 'X', ''))).toBe(false);
  });

  it('peut désactiver les nouvelles tentatives (tests)', () => {
    expect(createQueryClient({ retry: false }).getDefaultOptions().queries?.retry).toBe(false);
  });
});
