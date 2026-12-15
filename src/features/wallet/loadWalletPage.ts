/**
 * Charge le chunk de la page d'accueil (PERF-1). Partagé par la route et par le préchargement de la
 * page de connexion : un seul point d'entrée, donc un seul chunk et un seul téléchargement.
 */
export function loadWalletPage() {
  return import('./WalletPage');
}
