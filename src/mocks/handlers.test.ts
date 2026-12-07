import { ApiError, apiFetch } from '@/api/client';
import { type TransferRequest, walletSchema } from '@/api/types';

const walletsSchema = walletSchema.array();
import { loginAsDemoUser } from '@/test/render';

const transfer = (body: TransferRequest) =>
  apiFetch('/wallets/transfer', { method: 'POST', body, schema: walletsSchema });

describe('Faux backend : POST /api/wallets/transfer', () => {
  beforeEach(loginAsDemoUser);

  it('déplace le montant et les GET suivants reflètent le changement', async () => {
    await transfer({ from: 'meal', to: 'mobility', amount: 10 });

    const wallets = await apiFetch('/wallets', { schema: walletsSchema });
    expect(wallets.find((w) => w.benefit === 'meal')?.balance).toBe(132.5);
    expect(wallets.find((w) => w.benefit === 'mobility')?.balance).toBe(56.2);
  });

  it('repart des données initiales à chaque test (resetMockData)', async () => {
    const wallets = await apiFetch('/wallets', { schema: walletsSchema });
    expect(wallets.find((w) => w.benefit === 'meal')?.balance).toBe(142.5);
  });

  it('refuse un transfert supérieur au solde (422)', async () => {
    await expect(transfer({ from: 'mobility', to: 'gift', amount: 46.21 })).rejects.toEqual(
      new ApiError(422, 'INSUFFICIENT_FUNDS', 'Solde Mobilité insuffisant pour ce transfert.'),
    );
  });

  it('refuse un montant nul ou un transfert vers le même solde (422)', async () => {
    await expect(transfer({ from: 'meal', to: 'gift', amount: 0 })).rejects.toMatchObject({
      status: 422,
      code: 'INVALID_TRANSFER',
    });
    await expect(transfer({ from: 'meal', to: 'meal', amount: 5 })).rejects.toMatchObject({
      status: 422,
      code: 'INVALID_TRANSFER',
    });
  });
});
