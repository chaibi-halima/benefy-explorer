import type { BaseQueryFn } from '@reduxjs/toolkit/query';
import type { z } from 'zod';
import { ApiError, apiFetch, type Query } from './client';

/** Arguments d'un endpoint RTK Query : le même contrat que `apiFetch`, schéma zod obligatoire. */
export interface ApiQueryArgs {
  path: string;
  schema: z.ZodType;
  query?: Query;
}

/**
 * Erreur de l'API telle que RTK Query la range dans le store. Un objet simple et non une instance
 * d'`ApiError` : l'état Redux doit rester sérialisable (devtools, middleware de vérification).
 */
export interface ApiErrorPayload {
  status: number;
  code: string;
  message: string;
}

export function isApiErrorPayload(value: unknown): value is ApiErrorPayload {
  return typeof value === 'object' && value !== null && 'status' in value && 'code' in value;
}

/**
 * `baseQuery` de RTK Query branché sur `apiFetch` : on garde la base URL, le token, la validation zod
 * et l'annulation (`signal`), au lieu de `fetchBaseQuery` qui les réécrirait.
 * Une erreur HTTP devient `{ error }` ; une erreur réseau est relancée et RTK Query en fait une `SerializedError`.
 */
export const apiBaseQuery: BaseQueryFn<ApiQueryArgs, unknown, ApiErrorPayload> = async (
  { path, schema, query },
  { signal },
) => {
  try {
    return { data: await apiFetch(path, { schema, query, signal }) };
  } catch (error) {
    if (error instanceof ApiError) {
      return { error: { status: error.status, code: error.code, message: error.message } };
    }
    throw error;
  }
};
