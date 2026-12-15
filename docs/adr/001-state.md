# ADR 001 : état client, Zustand ou Redux Toolkit

- **Statut** : accepté (ARCH-1)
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
| Devtools | middleware `devtools` de `zustand/middleware` à ajouter store par store (même extension Redux DevTools) ; sans lui, rien | actifs par défaut (`configureStore`, option `devTools = true`) : historique des actions nommées, diff d'état, time-travel. **Actifs aussi en production** : Benefy inverse ce défaut (`makeStore({ devTools })`, `true` en dev seulement) |
| Conventions imposées | aucune (libre, donc à cadrer en équipe) | fortes : actions nommées `explorer/setQuery`, reducers purs, état sérialisable |

Vérification des devtools : lue dans le code de `@reduxjs/toolkit` 2.15 installé (`devTools = true` par défaut,
branchement sur `window.__REDUX_DEVTOOLS_EXTENSION_COMPOSE__`). Pas encore observée dans un navigateur avec
l'extension : à faire avec `npm run dev` avant l'entretien, pour pouvoir la montrer.

Les tests d'intégration d'`ExplorerPage` n'ont **pas été modifiés**, à part la suppression du `reset()` dans
le `beforeEach` : ils interrogent les rôles accessibles, pas le store.

## Bonus : RTK Query pour le détail commerçant

La page `/explorer/:id` et le préchargement au survol de `MerchantCard` passent par RTK Query
(`features/explorer/merchantsApi.ts`) ; la liste reste sous React Query. Les deux bibliothèques cohabitent.

- **Brancher RTK Query sur l'existant** : un `baseQuery` maison (`api/rtkBaseQuery.ts`) appelle `apiFetch`,
  pour garder la base URL, le token, l'annulation et la validation zod. `fetchBaseQuery` les aurait réécrits.
- **Erreurs** : RTK Query range l'erreur dans l'état Redux, qui doit rester sérialisable. `ApiError` (une
  classe) est donc convertie en objet `{ status, code, message }`, et la page teste `isApiErrorPayload(error)`
  au lieu de `error instanceof ApiError`.
- **401** : React Query la traite dans `QueryCache.onError` ; RTK Query a besoin d'un middleware Redux
  (`logoutOnUnauthorized` dans `app/store.ts`). La règle « une 401 est traitée à un seul endroit » devient
  deux endroits, un par bibliothèque.

| Critère | React Query (avant) | RTK Query (bonus) |
|---|---|---|
| Code propre à la requête | `merchantQuery` (6 lignes) + une clé dans `merchantKeys` | `merchantsApi.ts` (25 lignes) + `rtkBaseQuery.ts` (43 lignes, réutilisable) + middleware 401 (8 lignes) |
| Hook dans la page | `useQuery(merchantQuery(id))` | `useGetMerchantQuery(id)`, généré par `createApi` |
| Préchargement | `queryClient.prefetchQuery(...)`, fraîcheur via `staleTime: 60_000` | `usePrefetch('getMerchant', { ifOlderThan: 60 })` |
| Clés de cache | factory écrite à la main (`merchantKeys`) | dérivées de l'endpoint et de son argument |
| Nouvelles tentatives sur 5xx | 2, règle dans `createQueryClient` | **aucune** : à ajouter avec l'utilitaire `retry` de RTK Query (non fait, voir ci-dessous) |
| Erreur dans le composant | instance d'`ApiError` | objet sérialisable, ou `SerializedError` pour une erreur réseau |
| Devtools | panneau React Query (`ReactQueryDevtools`) | Redux DevTools : chaque requête est une action (`pending` / `fulfilled` / `rejected`) |
| Bundle (gzip, mesuré) | 168,5 Ko | **187,4 Ko (+18,9 Ko)**, React Query restant chargé pour le reste de l'app |

Tests : les 4 tests de la page détail n'ont **pas été modifiés** et passent. Un test 401, écrit avant la
migration, passait déjà avec React Query et passe avec RTK Query. Les deux tests de préchargement lisaient
le cache de React Query (`queryClient.getQueryState`) : ils observent maintenant **les requêtes vues par
MSW**, ce qui les rend indépendants de la bibliothèque. C'est la seule modification de test, et elle
améliore le test (on vérifie aussi qu'un second survol ne relance pas la requête).

Écart volontairement laissé : pas de nouvelle tentative sur 5xx. L'utilitaire `retry` de RTK Query applique
un délai exponentiel qui ralentirait les tests d'erreur, à moins de rendre ce délai configurable. On ne paie
pas ce coût pour un exercice de comparaison : c'est noté, pas corrigé.

**Verdict du bonus** : RTK Query est cohérent et bien typé, mais dans une application déjà sous React Query,
il **double** la configuration transverse (401, retry, devtools, cache) pour un gain nul. Il se justifie
dans une application déjà sous Redux, où il évite d'ajouter une bibliothèque. Dans Benefy, la recommandation
est de revenir à React Query pour le détail si le code devait vivre au-delà de l'exercice.

## Quand choisir quoi

Les mesures montrent que **la performance ne départage pas** les deux : même mécanisme
(`useSyncExternalStore` + sélecteurs), mêmes rendus. Le choix se fait sur l'organisation et l'outillage.

- **Zustand** : état client de taille modeste, possédé par une équipe ; besoin de lire l'état hors de React
  (client API, `QueryCache`) ; on veut le moins de plomberie possible. C'est le cas de la plupart des
  applications dont l'état serveur est déjà dans React Query : il reste peu d'état client.
- **Redux Toolkit** : état client volumineux et partagé entre plusieurs équipes, où des conventions imposées
  (actions nommées, reducers purs) évitent que chacun invente sa façon de faire ; besoin de tracer, rejouer
  ou journaliser les événements (devtools, undo/redo, middleware d'audit) ; base de code Redux existante.
- **Context React** : valeur qui change rarement (thème, langue) ; sans sélecteur, tous les consommateurs
  re-rendent à chaque changement.
- **RTK Query** : seulement si l'application est déjà sous Redux et qu'on veut un seul outil. Ici, React
  Query est déjà en place, avec la validation zod et la gestion des 401 : le bonus (ci-dessus) montre que
  les deux ensemble doublent la configuration transverse.

## Décision

- **Zustand reste l'outil par défaut** pour tout nouvel état client de Benefy : l'état client y est petit
  (5 filtres, une session, des favoris, des toasts) et deux stores ont besoin d'être lus hors de React.
- **Explorer reste sous Redux Toolkit**, en périmètre limité : la mission demande Redux, et ce slice montre
  le schéma complet (slice, fabrique de store, hooks typés, `preloadedState` dans les tests).
- **On ne généralise pas RTK**, et la migration ne doit pas s'étendre à d'autres stores sans un nouvel ADR.

Critères décisifs : le **coût** (+8,2 Ko gzip et une couche de plomberie pour un gain de rendu nul) contre
le **seul gain net** constaté, l'isolation des tests par `makeStore()` ; or ce gain s'obtient aussi avec
Zustand (`createStore` de `zustand/vanilla` + un Context), sans changer de bibliothèque.

On réévaluera si l'état client grossit nettement, ou si plusieurs équipes doivent écrire dans le même état.

## Conséquences

- Deux bibliothèques d'état client cohabitent tant que la décision n'est pas prise : c'est le coût d'un
  exercice comparatif, à ne pas laisser durer dans un vrai projet.
- `authStore` et `toastStore` **ne peuvent pas** passer tels quels à RTK avec une fabrique : `queryClient.ts`
  et `authStore.ts` lisent `useAuthStore.getState()` / `useToastStore.getState()` hors de React (déconnexion
  sur 401, toast d'erreur, token pour `apiFetch`). Il faudrait passer le store à `createQueryClient` ou
  revenir à un singleton.
- Premier import `features/ → app/` (les hooks typés de `app/store.ts`) : c'est l'organisation recommandée
  par RTK, sans cycle puisque le slice n'importe pas `app/`.
- +8,2 Ko gzip chargés sur toutes les pages, et +18,9 Ko de plus avec RTK Query (bonus). Le code splitting
  par route (PERF-1) n'y change rien : le store est créé dans `App`, et il importe le slice et l'API
  d'Explorer. Il faudrait injecter les reducers à la demande (`combineSlices().inject()`).
- Les devtools de RTK sont actifs en production par défaut : n'importe qui avec l'extension pourrait lire
  l'état et rejouer des actions. Benefy inverse ce défaut : `makeStore({ devTools })` vaut `false` sauf si
  on le demande, et `main.tsx` (seul fichier qui lit `import.meta.env`) passe `import.meta.env.DEV` à `App`.
  Un test (`app/store.test.ts`) vérifie que l'extension n'est pas branchée par défaut.
