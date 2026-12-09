import type { BaseQueryApi } from '@reduxjs/toolkit/query';
import { http, HttpResponse } from 'msw';
import { z } from 'zod';
import { server } from '@/mocks/server';
import { apiBaseQuery, isApiErrorPayload } from './rtkBaseQuery';

const pingSchema = z.object({ ok: z.boolean() });

// Le baseQuery ne lit que `signal` ; le reste de l'objet `api` est fourni par RTK Query à l'exécution.
const api = (signal = new AbortController().signal) => ({ signal }) as BaseQueryApi;

describe('apiBaseQuery (RTK Query → apiFetch)', () => {
  it('renvoie { data } : la réponse validée par le schéma', async () => {
    server.use(http.get('/api/ping', () => HttpResponse.json({ ok: true })));

    await expect(apiBaseQuery({ path: '/ping', schema: pingSchema }, api(), {})).resolves.toEqual({
      data: { ok: true },
    });
  });

  it('transmet les paramètres de requête', async () => {
    server.use(
      http.get('/api/ping', ({ request }) => HttpResponse.json({ ok: new URL(request.url).searchParams.has('q') })),
    );

    await expect(
      apiBaseQuery({ path: '/ping', schema: pingSchema, query: { q: 'pain' } }, api(), {}),
    ).resolves.toEqual({ data: { ok: true } });
  });

  it('renvoie { error } sérialisable (pas une instance d’ApiError) pour une erreur HTTP', async () => {
    server.use(
      http.get('/api/ping', () => HttpResponse.json({ code: 'NOT_FOUND', message: 'Introuvable' }, { status: 404 })),
    );

    const result = await apiBaseQuery({ path: '/ping', schema: pingSchema }, api(), {});

    expect(result).toEqual({ error: { status: 404, code: 'NOT_FOUND', message: 'Introuvable' } });
    expect(Object.getPrototypeOf(result.error)).toBe(Object.prototype);
  });

  it('laisse remonter une erreur réseau (RTK Query la range en SerializedError)', async () => {
    server.use(http.get('/api/ping', () => HttpResponse.error()));

    await expect(apiBaseQuery({ path: '/ping', schema: pingSchema }, api(), {})).rejects.toThrow();
  });

  it('transmet le signal d’annulation', async () => {
    server.use(http.get('/api/ping', () => HttpResponse.json({ ok: true })));
    const controller = new AbortController();
    controller.abort();

    await expect(apiBaseQuery({ path: '/ping', schema: pingSchema }, api(controller.signal), {})).rejects.toThrow();
  });
});

describe('isApiErrorPayload', () => {
  it('reconnaît une erreur de l’API, et seulement elle', () => {
    expect(isApiErrorPayload({ status: 401, code: 'UNAUTHORIZED', message: '' })).toBe(true);
    expect(isApiErrorPayload({ name: 'TypeError', message: 'Failed to fetch' })).toBe(false);
    expect(isApiErrorPayload(undefined)).toBe(false);
  });
});
