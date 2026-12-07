import { parseEnv } from './env';

describe('parseEnv', () => {
  it('applique les valeurs par défaut : /api et mocks désactivés', () => {
    expect(parseEnv({})).toEqual({ apiUrl: '/api', useMocks: false });
  });

  it('lit VITE_API_URL et VITE_USE_MOCKS', () => {
    expect(parseEnv({ VITE_API_URL: 'https://api.benefy.fr/v1', VITE_USE_MOCKS: 'true' })).toEqual({
      apiUrl: 'https://api.benefy.fr/v1',
      useMocks: true,
    });
  });

  it('refuse une valeur de VITE_USE_MOCKS autre que true ou false', () => {
    expect(() => parseEnv({ VITE_USE_MOCKS: 'oui' })).toThrow(/VITE_USE_MOCKS/);
  });

  it('refuse une VITE_API_URL qui n’est ni un chemin ni une URL http(s)', () => {
    expect(() => parseEnv({ VITE_API_URL: 'api.benefy.fr' })).toThrow(/VITE_API_URL/);
    expect(() => parseEnv({ VITE_API_URL: 'ftp://api.benefy.fr' })).toThrow(/VITE_API_URL/);
  });
});
