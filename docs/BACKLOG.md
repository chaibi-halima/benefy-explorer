# Backlog d'entraînement

Chaque ticket est rattaché à une exigence de l'appel d'offre (colonne **AO**).
Traite-les comme en Feature Team : une branche par ticket, une PR, la CI au vert, et
une auto-revue avec la *Definition of Done* en bas de page.

Difficulté : 🟢 facile · 🟡 moyen · 🔴 avancé

---

## Sprint 1 : fonctionnalités et composants

### EXP-1 🟢 Favoris commerçants
**AO :** composants React réutilisables, state management (Zustand)

En tant qu'utilisatrice, je veux mettre un commerçant en favori pour le retrouver vite.

- [x] Créer `favoritesStore` (Zustand + `persist`) : `toggle(id)`, `isFavorite(id)`
- [x] Ajouter dans `MerchantCard` un bouton cœur avec `aria-pressed` et un libellé explicite
      (« Ajouter Le Petit Bistrot aux favoris »)
- [x] Ajouter un filtre « Favoris uniquement » dans Explorer
- [x] Tests : le store (test unitaire) + le clic sur le bouton (RTL)

### EXP-2 🟡 Page détail commerçant
**AO :** intégration d'API REST, routing

- [x] Route `/explorer/:id` + `merchantQuery(id)` dans `features/explorer/api.ts`
      (l'endpoint `GET /api/merchants/:id` existe déjà dans les mocks)
- [x] Gérer la 404 avec un écran dédié
- [x] **Prefetch** au survol de la carte (`queryClient.prefetchQuery`)
- [x] Remonter le focus sur le `<h1>` à l'arrivée sur la page (accessibilité)

### EXP-3 🟡 Infinite scroll des opérations
**AO :** React Query, performance

- [x] Remplacer la pagination par `useInfiniteQuery` + `IntersectionObserver`
- [x] Conserver les filtres dans l'URL
- [x] Test : simuler l'intersection (mock d'`IntersectionObserver`)

### WAL-1 🟡 Transfert entre soldes (mutation)
**AO :** API REST, React Query (mutations)

- [x] Ajouter `POST /api/wallets/transfer` dans `mocks/handlers.ts`
      (refuser si solde insuffisant → 422 + message)
- [x] Formulaire accessible : labels, message d'erreur lié avec `aria-describedby`
- [x] `useMutation` avec **mise à jour optimiste** + rollback en cas d'erreur
- [x] Invalider `walletKeys.all` et `transactionKeys.all` au succès
      (fait dans `onSettled` : après un rollback aussi, on se resynchronise sur le serveur)

### UI-0 🟢 Thème visuel (hors backlog initial)
**AO :** composants modulaires, Sass

> Livré dans la branche `feat/exp-1-favoris` (commit `style(ui)`), et pas dans une branche dédiée :
> le thème touche les mêmes styles que les favoris (`MerchantCard`, chips), une seule PR évite les conflits.

- [x] Design tokens : couleur d'action bleu nuit, rouge de marque en accent, rayons, ombres teintées
- [x] Variantes de `Button` : plein, contour 2 px, texte seul
- [x] Accessibilité : contours de champs à 3:1 (WCAG 1.4.11), anneau de focus bleu vif
- [x] Police Ubuntu auto-hébergée via `@fontsource` (sous-ensemble latin, graisses 400 et 700)
- [x] Documentation : `docs/ARCHITECTURE.md` § 9

### UI-1 🟢 Design system minimal
**AO :** composants modulaires, Sass

- [x] Extraire `Select`, `TextField`, `Chip` dans `shared/ui` (aujourd'hui dupliqués)
- [x] Chaque composant : props typées, `forwardRef` si besoin, styles via tokens Sass
      (React 19 : `ref` est une prop ordinaire, `forwardRef` n'est plus nécessaire)
- [x] Bonus : Storybook avec un story par état (défaut, erreur, désactivé)

---

## Sprint 2 : architecture et qualité

### ARCH-1 🔴 Migrer un store vers Redux Toolkit
**AO :** Redux (listé dans l'environnement technique)

- [x] Réécrire `explorerStore` avec `createSlice` + `configureStore` + `<Provider>`
      (fabrique `makeStore(preloadedState)` dans `app/store.ts` : un store neuf par test, sans `reset()`)
- [x] Comparer les deux implémentations dans un court ADR (`docs/adr/001-state.md`) :
      verbosité, devtools, testabilité, quand choisir l'une ou l'autre
      (décision : Zustand par défaut, RTK limité à Explorer ; mesures identiques au Profiler, +8,2 Ko gzip)
- [x] Couper les devtools Redux en production (`makeStore({ devTools })`, valeur fournie par `main.tsx`)
- [x] Bonus : RTK Query à la place de React Query pour **une** feature, puis comparer
      (détail commerçant + préchargement ; `baseQuery` sur `apiFetch`, middleware 401 ; pas de retry 5xx, noté dans l'ADR)

### ARCH-2 🟡 Error Boundary et gestion d'erreurs globale
- [x] `errorElement` de React Router + un `ErrorBoundary` par page
      (une route sans chemin sous `Layout` pour les pages, qui gardent l'en-tête et la navigation ; une autre à
      la racine pour le reste ; React Router efface l'erreur à la navigation)
- [x] Toast global sur les erreurs de mutation (`MutationCache.onError`)
      (réseau et 5xx → toast avec `meta.errorMessage` ; 401 → déconnexion, aussi pour les mutations ;
      refus métier 4xx → laissé à l'écran, sur le bon champ)

### ARCH-3 🟡 Variables d'environnement et vrai backend
- [x] `VITE_API_URL` et `VITE_USE_MOCKS` ; MSW activé seulement si `VITE_USE_MOCKS=true`
- [x] Valider les réponses API avec **zod** (le contrat n'est plus « supposé »)
- [x] Faux backend : sauvegarder ses données (soldes, opérations) dans le `sessionStorage` en dev, pour
      qu'un transfert survive au rechargement de la page ; les tests repartent de zéro (`resetMockData`)

### FORM-1 🟡 Formulaires avec React Hook Form + Zod
**AO :** composants React réutilisables, bonnes pratiques

> Prérequis : UI-1 (`TextField` et `Select` qui transmettent leur `ref`) et ARCH-3 (zod installé).

- [x] Migrer `TransferForm` vers `useForm` + `zodResolver` : un schéma Zod pour les règles
      (montant, soldes différents, solde suffisant) et le type du formulaire déduit du schéma (`z.infer`)
      (`createTransferSchema(wallets)` : `z.input` pour la saisie, `z.output` pour l'envoi)
- [x] Afficher le 422 du serveur sur le champ Montant avec `setError`
- [x] Focus sur le premier champ en erreur à la soumission, validation au premier passage (`mode: 'onTouched'`)
      (les `Select` passent par `useController`, appelé avant `register` : RHF suit l'ordre d'enregistrement)
- [x] Garder les tests existants de WAL-1 **sans les modifier** : ils décrivent le comportement, pas l'implémentation
- [x] Comparer les deux versions dans un court ADR (`docs/adr/002-formulaires.md`) : lignes de code,
      re-rendus mesurés au Profiler, accessibilité, quand choisir l'une ou l'autre

### TEST-1 🟢 Couverture
**AO :** tests automatisés (Jest, RTL)

- [x] Atteindre 80 % de couverture (`npm run test:coverage`) et ajouter un seuil
      `coverageThreshold` dans `jest.config.cjs`
      (77 % → 96 % des lignes, surtout en excluant les stories, testées par Storybook ; seuil « cliquet »
      90/85/85/90, et 100 % des lignes de `src/api/`)
- [x] Tester `apiFetch` : 204, corps d'erreur invalide, en-tête Authorization
      (plus `Content-Type`, paramètres vides, `isBusinessError`, règle de retry ; contrôlés par mutation)

### TEST-2 🟡 Cypress
**AO :** Cypress (en plus de Playwright)

- [ ] Installer Cypress, réécrire `e2e/parcours-utilisateur.spec.ts` en Cypress
- [ ] Ajouter un test de composant Cypress sur `MerchantCard`
- [ ] Noter les différences avec Playwright (API, parallélisme, traces, CI)

---

## Sprint 3 : performance, accessibilité, industrialisation

### PERF-1 🟡 Code splitting
**AO :** optimisation des performances

- [x] `lazy()` + `Suspense` sur Explorer et Opérations (voir le TODO dans `app/routes.tsx`)
      (`route.lazy` de React Router sur toutes les pages connectées, Accueil compris, préchargé au premier
      focus du formulaire de connexion ; Login et Layout restent dans le chunk principal)
- [x] Mesurer avant/après : `npx vite build` (taille des chunks) + Lighthouse
      (`/login` : JS au démarrage 187 → 166 Ko gzip, TBT 250 → 170 ms, score 88 → 90, FCP +0,1 s ;
      cf. `docs/ARCHITECTURE.md` § 7)
- [x] Analyser le bundle (`rollup-plugin-visualizer`)
      (`npm run analyze` ; le chunk « States » est en fait React Router, « types » est zod)

### PERF-2 🔴 Virtualisation
- [ ] Passer les mocks à 5 000 commerçants
- [ ] Profiler avec React DevTools Profiler, puis virtualiser la liste (`@tanstack/react-virtual`)
- [ ] Vérifier que `memo` / `useMemo` / `useCallback` ont un effet *mesuré*, pas supposé

### A11Y-1 🟡 Audit RGAA / WCAG
**AO :** accessibilité

- [ ] Ajouter `jest-axe` et un test `toHaveNoViolations` par page
- [ ] Ajouter `@axe-core/playwright` dans les tests E2E
- [ ] Parcours complet au clavier et au lecteur d'écran (NVDA ou VoiceOver)
- [ ] Annoncer les changements de page (titre du document + focus)
- [ ] Corriger le contraste du texte de `BenefitBadge` (Repas 3,58, Cadeaux 4,34, Mobilité 3,71 ;
      4,5 exigé) : signalé par l'addon a11y de Storybook pendant UI-1

### OPS-1 🟢 Docker et CI
**AO :** Git, Docker, CI/CD

- [ ] `docker build -t benefy . && docker run -p 8080:80 benefy`, puis ouvrir `/explorer` et
      rafraîchir (le fallback SPA de nginx doit fonctionner)
- [ ] Ajouter Husky + lint-staged (lint et tests au pre-commit)
- [ ] Ajouter un job qui publie l'image sur GHCR quand on pousse sur `main`

---

## Sprint 4 : l'IA dans le flux de dev
**AO :** « amélioration continue des pratiques de développement, notamment à travers l'utilisation de l'IA »

### AI-1 🟢 Tests assistés par IA
- [ ] Faire générer par un assistant IA les tests d'un composant, puis les **relire de façon critique** :
      trouver au moins un test inutile, fragile ou faux
- [ ] Documenter le prompt utilisé et les corrections dans `docs/ai-log.md`

### AI-2 🟡 Recherche en langage naturel dans Explorer
- [ ] Champ « Que cherchez-vous ? » → l'intention est convertie en filtres
      (`"une boulangerie à Lyon qui prend les titres repas"` → `{category, q, benefit}`)
- [ ] Commencer par un parseur à règles **mocké**, avec une interface prévue pour brancher un LLM
      derrière une route backend (jamais de clé API dans le front)

### AI-3 🟢 Revue de code assistée
- [ ] Faire relire une de tes PR par un assistant IA, puis trier les remarques : pertinentes, discutables, fausses
- [ ] Préparer une réponse d'entretien : « Comment utilisez-vous l'IA au quotidien, et quelles en sont les limites ? »

---

## Hors sprint : retours d'usage
Tickets nés en utilisant l'application, pas de l'appel d'offre.

### TX-1 🟢 Réinitialiser les filtres des opérations
**AO :** composants React réutilisables, accessibilité

> Incohérence relevée : Explorer a un bouton « Réinitialiser », la page Opérations n'en avait pas.

- [x] Bouton « Réinitialiser » toujours visible dans les filtres (comme Explorer : pas de bouton qui apparaît
      et disparaît, le focus reste en place)
- [x] « Effacer les filtres » dans l'état vide
- [x] Vider l'URL avec une nouvelle entrée d'historique : « précédent » ramène les filtres
- [x] Tests : réinitialisation (URL, listes, total) et état vide (liste vide simulée avec `server.use`)

### TX-2 🟢 Valider les filtres lus dans l'URL
**AO :** bonnes pratiques, robustesse

> Bug relevé pendant TX-1 : `/transactions?kind=remboursement` affiche « Tous » dans la liste Type, mais envoie
> le filtre invalide à l'API, d'où « Aucune opération ne correspond à ces filtres ». L'URL est lue avec un
> `as TransactionKind`, sans vérification.

- [x] Valider `benefit` et `kind` (schémas zod de `src/api/types.ts`) ; ignorer une valeur inconnue
- [x] Décider : nettoyer l'URL (`replace`) ou la laisser telle quelle
      (décision : laissée telle quelle ; l'écran et la requête ignorent la valeur, pas d'effet qui réécrit l'URL)
- [x] Test : une URL invalide affiche toutes les opérations et « Tous » dans les listes
- [x] Revue de TX-1 : état vide sans filtre actif → « Aucune opération pour l'instant », sans bouton
- [x] Revue de TX-1 : après « Effacer les filtres », le bouton disparaît ; replacer le focus au lieu de le
      perdre sur `body`
      (focus donné à « Réinitialiser » dans le gestionnaire de clic, avant le démontage ; `Button` accepte une `ref`)

### TX-3 🟢 Focus perdu après « Effacer les filtres » dans Explorer
**AO :** accessibilité

> Même défaut que celui corrigé sur la page Opérations en TX-2 (relevé par la revue de TX-1) : dans l'état vide
> d'Explorer, « Effacer les filtres » et « Effacer les autres filtres » disparaissent avec la liste vide, et le
> focus clavier repart sur `body`.

- [x] Tests : après le clic au clavier, la liste revient et le focus est sur la bonne cible
- [x] « Effacer les filtres » → focus sur « Réinitialiser » (même action, toujours affiché)
- [x] « Effacer les autres filtres » → focus sur la chip « Favoris uniquement »
      (le filtre qui reste actif ; « Réinitialiser » effacerait aussi les favoris au second appui)

---

## Definition of Done
- Typecheck, lint et tests passent (`npm run typecheck && npm run lint && npm test`)
- Nouveau code testé (comportement utilisateur, pas détails d'implémentation)
- Accessible au clavier, libellés explicites, contraste AA
- Responsive : 390 px et 1280 px vérifiés
- Pas de `any`, pas de `console.log`, pas de TODO laissé sans ticket
