import { http, HttpResponse } from 'msw';
import { z } from 'zod';
import { useAuthStore } from '@/features/auth/authStore';
import { server } from '@/mocks/server';
import { ApiError, apiFetch, configureApi, isBusinessError } from './client';

const pingSchema = z.object({ ok: z.boolean() });

describe('apiFetch', () => {
  afterEach(() => configureApi({ baseUrl: '/api' }));

  it('renvoie la réponse quand elle respecte le schéma', async () => {
    server.use(http.get('/api/ping', () => HttpResponse.json({ ok: true })));

    await expect(apiFetch('/ping', { schema: pingSchema })).resolves.toEqual({ ok: true });
  });

  it('préfixe les chemins avec la baseUrl configurée (VITE_API_URL)', async () => {
    server.use(http.get('https://api.exemple.fr/v1/ping', () => HttpResponse.json({ ok: true })));
    configureApi({ baseUrl: 'https://api.exemple.fr/v1/' });

    await expect(apiFetch('/ping', { schema: pingSchema })).resolves.toEqual({ ok: true });
  });

  it('rejette une réponse qui ne respecte pas le contrat (INVALID_RESPONSE)', async () => {
    server.use(http.get('/api/ping', () => HttpResponse.json({ ok: 'oui' })));

    const error = await apiFetch('/ping', { schema: pingSchema }).catch((e: unknown) => e);
    expect(error).toBeInstanceOf(ApiError);
    expect(error).toMatchObject({ status: 200, code: 'INVALID_RESPONSE' });
  });

  it('renvoie undefined pour une 204 sans schéma', async () => {
    server.use(http.delete('/api/ping', () => new HttpResponse(null, { status: 204 })));

    await expect(apiFetch('/ping', { method: 'DELETE' })).resolves.toBeUndefined();
  });

  it('fait un GET sans corps quand on ne passe aucune option', async () => {
    let method = '';
    server.use(
      http.all('/api/ping', ({ request }) => {
        method = request.method;
        return new HttpResponse(null, { status: 204 });
      }),
    );

    await expect(apiFetch('/ping')).resolves.toBeUndefined();
    expect(method).toBe('GET');
  });

  it('transforme un corps d’erreur illisible en ApiError UNKNOWN, avec le statut HTTP', async () => {
    // page HTML d'un proxy ou d'une passerelle : pas le format { code, message } du contrat
    server.use(
      http.get('/api/ping', () =>
        new HttpResponse('<html>Bad Gateway</html>', { status: 502, statusText: 'Bad Gateway' }),
      ),
    );

    const error = await apiFetch('/ping', { schema: pingSchema }).catch((e: unknown) => e);
    expect(error).toBeInstanceOf(ApiError);
    expect(error).toMatchObject({ status: 502, code: 'UNKNOWN', message: 'Bad Gateway' });
  });

  it('garde le code et le message du serveur quand le corps d’erreur respecte le contrat', async () => {
    server.use(
      http.get('/api/ping', () =>
        HttpResponse.json({ code: 'INSUFFICIENT_FUNDS', message: 'Solde insuffisant.' }, { status: 422 }),
      ),
    );

    await expect(apiFetch('/ping', { schema: pingSchema })).rejects.toMatchObject({
      status: 422,
      code: 'INSUFFICIENT_FUNDS',
      message: 'Solde insuffisant.',
    });
  });

  describe('en-têtes et URL', () => {
    let request: Request | undefined;
    beforeEach(() => {
      request = undefined;
      const capture = ({ request: r }: { request: Request }) => {
        request = r;
        return HttpResponse.json({ ok: true });
      };
      server.use(http.get('/api/ping', capture), http.post('/api/ping', capture));
    });

    it('envoie le token de la session dans Authorization', async () => {
      useAuthStore.setState({ token: 'demo-token' });
      await apiFetch('/ping', { schema: pingSchema });

      expect(request?.headers.get('Authorization')).toBe('Bearer demo-token');
    });

    it('n’envoie pas d’en-tête Authorization sans session', async () => {
      await apiFetch('/ping', { schema: pingSchema });

      expect(request?.headers.has('Authorization')).toBe(false);
    });

    it('déclare un corps JSON seulement quand il y en a un', async () => {
      await apiFetch('/ping', { schema: pingSchema });
      expect(request?.headers.has('Content-Type')).toBe(false);

      await apiFetch('/ping', { method: 'POST', body: { amount: 12.5 }, schema: pingSchema });
      expect(request?.headers.get('Content-Type')).toBe('application/json');
      await expect(request?.json()).resolves.toEqual({ amount: 12.5 });
    });

    it('ignore les paramètres de requête vides', async () => {
      await apiFetch('/ping', { schema: pingSchema, query: { q: 'pain', page: 2, benefit: '', kind: null, sort: undefined } });

      expect(new URL(request?.url ?? '').search).toBe('?q=pain&page=2');
    });
  });
});

describe('isBusinessError', () => {
  it.each([400, 404, 409, 422])('vrai pour un refus métier (%i) : l’écran l’affiche', (status) => {
    expect(isBusinessError(new ApiError(status, 'X', ''))).toBe(true);
  });

  it.each([401, 500, 503])('faux pour %i : traité globalement (déconnexion ou toast)', (status) => {
    expect(isBusinessError(new ApiError(status, 'X', ''))).toBe(false);
  });

  it('faux pour une erreur réseau, qui n’est pas une ApiError', () => {
    expect(isBusinessError(new TypeError('Failed to fetch'))).toBe(false);
  });
});
