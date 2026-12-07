import { http, HttpResponse } from 'msw';
import { z } from 'zod';
import { server } from '@/mocks/server';
import { ApiError, apiFetch, configureApi } from './client';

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
});
