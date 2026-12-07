import { apiFetch } from '@/api/client';
import { walletSchema } from '@/api/types';
import { loginAsDemoUser } from '@/test/render';
import { snapshotMockData, wallets } from './data';
import { MOCK_DATA_KEY, persistMockData } from './persistence';

const transfer = () =>
  apiFetch('/wallets/transfer', {
    method: 'POST',
    body: { from: 'meal', to: 'gift', amount: 10 },
    schema: walletSchema.array(),
  });

const balanceOf = (benefit: string) => wallets.find((w) => w.benefit === benefit)?.balance;

describe('Faux backend sauvegardé dans le sessionStorage', () => {
  let stop: () => void = () => {};
  beforeEach(loginAsDemoUser);
  afterEach(() => {
    stop();
    sessionStorage.clear();
  });

  it('sauvegarde les données après un transfert', async () => {
    stop = persistMockData(sessionStorage);
    await transfer();

    const saved = JSON.parse(sessionStorage.getItem(MOCK_DATA_KEY) ?? 'null') as ReturnType<
      typeof snapshotMockData
    >;
    expect(saved.wallets.find((w) => w.benefit === 'meal')?.balance).toBe(132.5);
    expect(saved.transactions[0].merchantName).toBe('Transfert depuis Repas');
  });

  it('restaure les données sauvegardées au démarrage (rechargement de la page)', async () => {
    stop = persistMockData(sessionStorage);
    await transfer();
    stop();

    // simule un rechargement : le module repart des données initiales…
    wallets.forEach((w) => (w.balance = 0));
    // …puis le démarrage relit la sauvegarde
    stop = persistMockData(sessionStorage);
    expect(balanceOf('meal')).toBe(132.5);
    expect(balanceOf('gift')).toBe(90);
  });

  it('ignore et supprime une sauvegarde invalide', () => {
    sessionStorage.setItem(MOCK_DATA_KEY, '{"wallets": "pas un tableau"}');

    stop = persistMockData(sessionStorage);

    expect(balanceOf('meal')).toBe(142.5);
    expect(sessionStorage.getItem(MOCK_DATA_KEY)).toBeNull();
  });

  it('ne sauvegarde plus rien une fois arrêté', async () => {
    persistMockData(sessionStorage)();
    await transfer();

    expect(sessionStorage.getItem(MOCK_DATA_KEY)).toBeNull();
  });
});
