import { onMockDataChange, restoreMockData, snapshotMockData } from './data';

/** Clé versionnée : changer le format des données = passer à v2, l'ancienne sauvegarde est ignorée. */
export const MOCK_DATA_KEY = 'benefy-mock-data-v1';

/**
 * Sauvegarde le faux backend dans un `Storage` pour qu'un transfert survive au rechargement.
 * Branché seulement en dev (`mocks/browser.ts`) : les tests Jest et les E2E (build de prod)
 * repartent toujours des données initiales.
 *
 * `sessionStorage` plutôt que `localStorage` : les données vivent le temps de l'onglet,
 * fermer l'onglet remet la démo à zéro.
 *
 * Renvoie la fonction qui arrête la sauvegarde.
 */
export function persistMockData(storage: Storage) {
  const saved = storage.getItem(MOCK_DATA_KEY);
  if (saved !== null) {
    let restored = false;
    try {
      restored = restoreMockData(JSON.parse(saved));
    } catch {
      // JSON illisible : traité comme une sauvegarde invalide
    }
    if (!restored) storage.removeItem(MOCK_DATA_KEY);
  }

  return onMockDataChange(() => {
    storage.setItem(MOCK_DATA_KEY, JSON.stringify(snapshotMockData()));
  });
}
