import { z } from 'zod';
import { apiErrorBodySchema } from './types';

export class ApiError extends Error {
  constructor(
    public readonly status: number,
    public readonly code: string,
    message: string,
  ) {
    super(message);
    this.name = 'ApiError';
  }
}

/**
 * Refus « métier » du serveur (4xx hors 401 : saisie refusée, solde insuffisant…) : c'est à l'écran
 * qui a envoyé la requête de l'afficher, sur le bon champ. Le reste (réseau, 5xx, 401) est traité
 * globalement par le QueryClient : toast ou déconnexion.
 */
export function isBusinessError(error: unknown): error is ApiError {
  return error instanceof ApiError && error.status >= 400 && error.status < 500 && error.status !== 401;
}

/**
 * Configuration injectée au démarrage par `main.tsx` (lu depuis `VITE_API_URL`).
 * Le client ne lit pas `import.meta.env` lui-même : il reste testable sous Jest (CommonJS),
 * et c'est l'application qui décide de sa configuration, pas le module réseau.
 */
let baseUrl = '/api';
export function configureApi(config: { baseUrl: string }) {
  baseUrl = config.baseUrl.replace(/\/+$/, '');
}

let tokenGetter: () => string | null = () => null;
/** Permet au store d'auth d'injecter le token sans dépendance circulaire. */
export function setTokenGetter(getter: () => string | null) {
  tokenGetter = getter;
}

export type Query = Record<string, string | number | boolean | undefined | null>;

interface FetchOptions {
  method?: string;
  body?: unknown;
  query?: Query;
  signal?: AbortSignal;
}

function buildUrl(path: string, query?: Query) {
  // Une base relative (« /api ») est résolue sur l'origine de la page ; une base absolue
  // (« https://api.exemple.fr/v1 ») est gardée telle quelle.
  const url = new URL(baseUrl + path, globalThis.location?.origin ?? 'http://localhost');
  Object.entries(query ?? {}).forEach(([k, v]) => {
    if (v !== undefined && v !== null && v !== '') url.searchParams.set(k, String(v));
  });
  return url.href;
}

/** Avec un schéma : la réponse est validée et typée par lui. */
export function apiFetch<S extends z.ZodType>(path: string, options: FetchOptions & { schema: S }): Promise<z.output<S>>;
/** Sans schéma : pour les réponses sans corps (204) ; rien n'est renvoyé. */
export function apiFetch(path: string, options?: FetchOptions): Promise<void>;
export async function apiFetch(path: string, options: FetchOptions & { schema?: z.ZodType } = {}): Promise<unknown> {
  const token = tokenGetter();
  const res = await fetch(buildUrl(path, options.query), {
    method: options.method ?? 'GET',
    signal: options.signal,
    headers: {
      Accept: 'application/json',
      ...(options.body !== undefined && { 'Content-Type': 'application/json' }),
      ...(token && { Authorization: `Bearer ${token}` }),
    },
    body: options.body !== undefined ? JSON.stringify(options.body) : undefined,
  });

  if (!res.ok) {
    const body = apiErrorBodySchema.safeParse(await res.json().catch(() => null));
    throw new ApiError(
      res.status,
      body.success ? body.data.code : 'UNKNOWN',
      body.success ? body.data.message : res.statusText,
    );
  }
  if (res.status === 204 || !options.schema) return undefined;

  const result = options.schema.safeParse(await res.json());
  if (!result.success) {
    // Le serveur a répondu, mais pas ce que le contrat promet : erreur explicite plutôt
    // qu'un « NaN € » ou un plantage plus loin dans un composant.
    throw new ApiError(
      res.status,
      'INVALID_RESPONSE',
      `Réponse inattendue de ${path} :\n${z.prettifyError(result.error)}`,
    );
  }
  return result.data;
}
