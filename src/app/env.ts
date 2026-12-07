import { z } from 'zod';

/**
 * Variables d'environnement de l'application, validées au démarrage.
 *
 * Rappel : tout `VITE_*` est **figé dans le bundle au build** et lisible par n'importe qui.
 * Jamais de secret ici, et une image Docker déjà buildée ne peut pas changer ces valeurs
 * (pour ça : un `config.json` servi au runtime, cf. ARCHITECTURE.md § 8).
 */
const envSchema = z.object({
  /** Chemin (« /api », même origine) ou URL http(s) absolue d'un backend */
  VITE_API_URL: z.union([z.string().startsWith('/'), z.url({ protocol: /^https?$/ })]).default('/api'),
  /** Faux backend MSW : activé seulement si la valeur est exactement « true » */
  VITE_USE_MOCKS: z
    .enum(['true', 'false'])
    .default('false')
    .transform((value) => value === 'true'),
});

export interface AppEnv {
  apiUrl: string;
  useMocks: boolean;
}

/**
 * Reçoit les variables brutes en paramètre plutôt que de lire `import.meta.env` :
 * testable sous Jest, et seul `main.tsx` touche à `import.meta.env`.
 */
export function parseEnv(raw: Record<string, unknown>): AppEnv {
  const result = envSchema.safeParse(raw);
  if (!result.success) {
    // Erreur au démarrage, avec le nom de la variable fautive, plutôt qu'un bug silencieux plus tard
    throw new Error(`Configuration invalide (fichiers .env) :\n${z.prettifyError(result.error)}`);
  }
  return { apiUrl: result.data.VITE_API_URL, useMocks: result.data.VITE_USE_MOCKS };
}
