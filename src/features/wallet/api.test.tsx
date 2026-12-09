import { QueryClientProvider } from '@tanstack/react-query';
import { renderHook, waitFor } from '@testing-library/react';
import type { ReactNode } from 'react';
import { createQueryClient } from '@/app/queryClient';
import { loginAsDemoUser } from '@/test/render';
import { useTransfer, walletsQuery } from './api';

describe('useTransfer', () => {
  beforeEach(loginAsDemoUser);

  it('fonctionne quand les soldes ne sont pas encore en cache (pas de mise à jour optimiste)', async () => {
    const queryClient = createQueryClient({ retry: false });
    const wrapper = ({ children }: { children: ReactNode }) => (
      <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
    );
    const { result } = renderHook(() => useTransfer(), { wrapper });

    result.current.mutate({ from: 'meal', to: 'gift', amount: 10 });

    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    // rien n'a été inventé dans le cache : il sera rempli par la prochaine lecture
    expect(queryClient.getQueryData(walletsQuery().queryKey)).toBeUndefined();
  });
});
