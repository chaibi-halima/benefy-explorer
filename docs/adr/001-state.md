# ADR 001 : état client, Zustand ou Redux Toolkit

- **Statut** : proposé (ARCH-1), brouillon à compléter
- **Contexte** : les filtres d'Explorer (recherche, catégorie, avantage, tri, « Favoris uniquement ») vivaient
  dans un store Zustand (`explorerStore`). Redux Toolkit est listé dans l'environnement technique de la
  mission : ARCH-1 migre ce store vers RTK pour comparer les deux sur le même code. Les données serveur
  restent dans React Query dans les deux versions (cf. `ARCHITECTURE.md` § 2).

## Ce qui a été fait

- `features/explorer/explorerSlice.ts` : `createSlice` (actions et reducer générés, mutations écrites avec
  Immer) et un sélecteur `selectExplorerFilters`, typé sur sa seule tranche pour ne pas dépendre de `app/`.
- `app/store.ts` : une **fabrique** `makeStore(preloadedState?)` plutôt qu'un store singleton, les types
  `RootState` et `AppDispatch` déduits du store, et les hooks typés `useAppSelector` / `useAppDispatch`
  (`useSelector.withTypes<RootState>()`).
- `<Provider>` dans `App.tsx` et dans `renderApp` / `renderWithProviders` (store neuf à chaque rendu).
- Les autres stores Zustand (session, favoris, toasts) sont **inchangés** : voir « Conséquences ».

## Comparaison mesurée

Rendus mesurés avec un `<Profiler onRender>` autour d'`ExplorerPage` (test Jest temporaire, même scénario sur
les deux versions). Chiffres = nombre de commits React dans la page.

| Scénario | Zustand | RTK |
|---|---|---|
| Saisir « pain » (4 touches) | 4 | 4 |
| Cliquer sur la chip « Boulangeries » (jusqu'aux résultats) | 2 | 2 |
| Activer « Favoris uniquement » | 1 | 1 |

- **Pourquoi aucun écart** : les deux bibliothèques s'appuient sur `useSyncExternalStore` et comparent le
  résultat du sélecteur avec `===`. La page lit tous les champs et chaque action en change un : un rendu
  par action dans les deux cas.
- **Piège évité** : un sélecteur qui construit un objet (`(s) => ({ ...s.explorer })`) renvoie une nouvelle
  référence à chaque appel ; la page re-rendrait à **chaque action dispatchée dans l'application**, même
  sans rapport (react-redux l'avertit en dev). D'où un `useAppSelector` par champ. Zustand a le même piège
  (résolu par `useShallow`).

| Critère | Zustand | Redux Toolkit |
|---|---|---|
| Lignes du store | 43 | 62 (slice) + 24 (`store.ts`, partagé par les futures slices) |
| Plomberie | aucune : `create()` renvoie directement le hook | `configureStore`, `<Provider>`, hooks typés, `dispatch(action())` dans les composants |
| Poids du bundle (mesuré, `vite build`) | 160,3 Ko gzip | **168,5 Ko gzip (+8,2 Ko)** : `@reduxjs/toolkit` + `react-redux` |
| Isolation des tests | store singleton : `reset()` à appeler dans chaque `beforeEach` | `makeStore()` : un store neuf par test, `preloadedState` pour partir d'un état donné |
| Test de la logique | via le hook ou `getState()` | reducer = fonction pure, testée sans React ni store (`explorerSlice.test.ts`) |
| Accès hors React | `useXxxStore.getState()` depuis n'importe quel module | seulement via l'instance du store (à transmettre explicitement, puisqu'il n'y a plus de singleton) |
| Devtools | middleware `devtools` à ajouter (même extension Redux DevTools) | actifs par défaut avec `configureStore` : historique des actions, diff d'état, time-travel |
| Conventions imposées | aucune (libre, donc à cadrer en équipe) | fortes : actions nommées `explorer/setQuery`, reducers purs, état sérialisable |

> **À compléter (toi)** : capture ou description de Redux DevTools sur Explorer (`npm run dev`, taper une
> recherche, regarder la liste des actions et le time-travel). Le conteneur de l'agent n'a pas de navigateur
> avec l'extension, cette ligne n'est donc pas encore vérifiée.

Les tests d'intégration d'`ExplorerPage` n'ont **pas été modifiés**, à part la suppression du `reset()` dans
le `beforeEach` : ils interrogent les rôles accessibles, pas le store.

## Quand choisir quoi

> **À compléter (toi)** : à partir des mesures ci-dessus. Pistes à trancher :
> - Taille et nombre d'équipes qui touchent l'état client ?
> - Besoin de tracer et rejouer les événements (devtools, journalisation des actions, undo) ?
> - Besoin d'accéder à l'état hors de React (client API, `QueryCache`) ?
> - Ce qu'apporte RTK Query face à React Query (bonus ARCH-1) ?

## Décision

> **À compléter (toi)** : garder RTK pour Explorer, revenir à Zustand, ou généraliser l'un des deux ?
> Justifier avec un ou deux critères du tableau, pas tous.

## Conséquences

- Deux bibliothèques d'état client cohabitent tant que la décision n'est pas prise : c'est le coût d'un
  exercice comparatif, à ne pas laisser durer dans un vrai projet.
- `authStore` et `toastStore` **ne peuvent pas** passer tels quels à RTK avec une fabrique : `queryClient.ts`
  et `authStore.ts` lisent `useAuthStore.getState()` / `useToastStore.getState()` hors de React (déconnexion
  sur 401, toast d'erreur, token pour `apiFetch`). Il faudrait passer le store à `createQueryClient` ou
  revenir à un singleton.
- Premier import `features/ → app/` (les hooks typés de `app/store.ts`) : c'est l'organisation recommandée
  par RTK, sans cycle puisque le slice n'importe pas `app/`.
- +8,2 Ko gzip chargés sur toutes les pages tant qu'il n'y a pas de code splitting (PERF-1).
