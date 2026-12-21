# Benefy Explorer

Projet d'entraînement pour une mission **Senior Frontend React** sur une plateforme d'avantages salariés
(type « super-app » : soldes repas / cadeaux / mobilité, historique, recherche de commerçants partenaires).
*Benefy* est une marque fictive.

> Compte de démo : `camille@demo.fr` / `demo1234`

## Démarrer

```bash
npm install
npm run dev          # http://localhost:5173
```

Aucun backend n'est nécessaire : l'API REST est simulée par **MSW** (Mock Service Worker), qui intercepte
les `fetch` dans le navigateur **et** dans les tests. Le même contrat sert donc partout (`src/api/types.ts`).

Node.js **22.12 ou plus** est requis (Storybook 11).

### Développement

| Commande | Rôle |
|---|---|
| `npm run dev` | Serveur de dev Vite, avec les React Query Devtools (logo flottant en bas à droite) |
| `npm run build` / `npm run preview` | Build de production / le servir en local sur le port 4173 |
| `npm run analyze` | Build + carte du bundle (`reports/bundle.html`, ouverte dans le navigateur) : ce que pèse chaque chunk |
| `npm run lint` / `npm run typecheck` | ESLint (avec règles a11y) / TypeScript strict |
| `docker build -t benefy . && docker run -p 8080:80 benefy` | Image nginx de production |

Configuration : `.env` (commité, sans secret) définit `VITE_API_URL` et `VITE_USE_MOCKS` ; surcharges locales
dans `.env.local` (ignoré par git). Voir [ARCHITECTURE.md § 8](docs/ARCHITECTURE.md#8-industrialisation).

### Tests Jest (unitaires et intégration)

| Commande | Rôle |
|---|---|
| `npm test` / `npm run test:watch` | Tous les tests (Jest + React Testing Library) / relance à chaque modification |
| `npx jest <chemin>` / `npx jest -t "<nom du test>"` | Un fichier / un test précis |
| `npm run test:coverage` | Couverture, avec seuil minimal (`coverageThreshold` dans `jest.config.cjs`) : sous le seuil, la commande et la CI échouent. Rapport HTML dans `coverage/lcov-report/index.html` |

### Tests E2E (Playwright)

Le serveur de test (build + preview sur le port 4173) démarre tout seul. Sans `--project=chromium` (ou
`--project=chrome`), les commandes `npx playwright test …` lancent les deux projets, donc chaque test deux fois.
`npx playwright install chromium` la première fois.

| Commande | Rôle |
|---|---|
| `npm run e2e` | Tous les tests, sans fenêtre (headless), dans le Chromium de Playwright |
| `npm run e2e:chrome` | Les mêmes tests dans ton Google Chrome installé, fenêtre visible |
| `npx playwright test --ui` | Interface interactive (projets `chromium` et `chrome` filtrables) : chronologie des actions, état de la page à chaque étape, mode *watch* |
| `npx playwright test --headed` | Affiche le navigateur pendant les tests |
| `npx playwright test --debug` | Pas à pas avec l'Inspector |
| `npx playwright test -g "<nom du test>"` | Un seul test (à combiner avec `--headed` ou `--debug`) |
| `npx playwright show-report` | Rapport du dernier lancement, avec traces et captures des échecs |
| `npx playwright codegen localhost:5173` | Génère le code d'un test pendant que tu cliques (avec `npm run dev` lancé) |

### Storybook

| Commande | Rôle |
|---|---|
| `npm run storybook` | Storybook sur http://localhost:6006 |
| `npm run build-storybook` | Version statique (`storybook-static/`) |
| `npx storybook tools test run` | Tests de toutes les stories (fonctions `play` + audit d'accessibilité) |
| `npx storybook tools test run --changed` | Seulement les stories touchées par les modifications en cours |
| http://localhost:6006/?path=/review/ | Page de revue des stories modifiées, créée par la commande `/ui-review` de Claude Code (Storybook lancé) |

## Ce qui est déjà fait (code de référence)

- **Connexion** : store Zustand persistant, routes protégées, redirection vers la page demandée,
  déconnexion automatique sur une 401 (gérée globalement dans le `QueryCache` et le `MutationCache`)
- **Accueil** : soldes par avantage, total, 5 dernières opérations, états chargement / erreur / réessayer
- **Opérations** : filtres **synchronisés avec l'URL**, défilement infini (`useInfiniteQuery` +
  `IntersectionObserver`) avec un bouton « Charger plus » pour le clavier, `keepPreviousData`
- **Explorer** : recherche avec debounce, chips de catégorie (`aria-pressed`), filtre par avantage, tri
- **Erreurs** : page d'erreur de route (`errorElement`) qui garde la navigation, toast global accessible
  sur les échecs de mutation (réseau, 5xx), refus métier affichés sur le bon champ
- **Performance** : une page = un chunk (`route.lazy`), accueil préchargé pendant la connexion, carte du bundle
  avec `npm run analyze` (voir [ARCHITECTURE.md § 7](docs/ARCHITECTURE.md#7-performance))
- **Thème** : design tokens Sass (bleu nuit pour les actions, rouge de marque en accent), police Ubuntu
  auto-hébergée (voir [ARCHITECTURE.md § 9](docs/ARCHITECTURE.md#9-thème-visuel-et-design-tokens))
- **Qualité** : 142 tests Jest/RTL (couverture ≈ 96 % des lignes, seuil vérifié en CI) (dont des scénarios d'erreur via `server.use`), 3 tests E2E Playwright,
  46 stories Storybook testées (interactions et accessibilité),
  ESLint + jsx-a11y, CI GitHub Actions (lint → types → tests → build → e2e → docker)

## Ce qu'il te reste à faire

👉 **[docs/BACKLOG.md](docs/BACKLOG.md)** : environ 20 tickets répartis en 4 sprints, chacun relié à une exigence de l'AO
(favoris, page détail, mutation optimiste, migration Redux Toolkit, Cypress, code splitting,
virtualisation, audit RGAA, Docker, et usage de l'IA dans le flux de dev).

👉 **[docs/CLAUDE_CODE.md](docs/CLAUDE_CODE.md)** : travailler le backlog avec Claude Code (hooks, MCP, sous-agents, `/ticket`).

👉 **[docs/ARCHITECTURE.md](docs/ARCHITECTURE.md)** : les choix techniques et les questions d'entretien associées.

👉 **[docs/ARCHITECTURE-reponses.md](docs/ARCHITECTURE-reponses.md)** : les réponses aux questions d'entretien associées.

👉 **[docs/QUESTIONS-TICKETS.md](docs/QUESTIONS-TICKETS.md)** : les questions d'entretien soulevées par chaque ticket
(favoris, page détail, défilement infini…), et leurs [réponses](docs/QUESTIONS-TICKETS-reponses.md).

## Structure

```
src/
  api/            client fetch typé + contrat de l'API
  app/            shell : routes, layout, QueryClient
  features/       une dossier par domaine métier (auth, wallet, transactions, explorer)
    <feature>/
      api.ts      query keys + queryOptions (React Query)
      *Page.tsx   écrans
      *.test.tsx  tests d'intégration au niveau de la page
  shared/         UI et utilitaires transverses (sans dépendance vers les features)
  mocks/          handlers MSW + données déterministes
  styles/         tokens Sass, mixins, styles globaux
e2e/              tests Playwright
```

## Note technique

MSW est épinglé en **2.7.x** : les versions plus récentes dépendent de paquets publiés uniquement en ESM,
que Jest (CommonJS) ne sait pas charger. C'est une vraie contrainte de projet, à connaître (bonus possible :
migrer vers Vitest et comparer).
