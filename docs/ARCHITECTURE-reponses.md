# Réponses aux questions d'entretien

Réponses aux questions de [ARCHITECTURE.md](ARCHITECTURE.md), formulées comme en entretien :
une réponse courte d'abord, puis les arguments.

---

## 1. « Comment éviter que `shared/` devienne un fourre-tout ? Quand passer à un monorepo ou à des micro-frontends ? »

**Réponse courte :** des règles de dépendances vérifiées automatiquement, et la règle « on ne mutualise qu'au
troisième usage ». Le monorepo répond à un besoin de **partage entre plusieurs applications**, les micro-frontends
à un besoin d'**autonomie de déploiement entre équipes**.

### Garder `shared/` propre
- **Une règle de dépendances, vérifiée par l'outillage :** `shared/` n'importe jamais depuis `features/`, et une
  feature n'importe pas directement une autre feature. On l'impose avec ESLint (`import/no-restricted-paths` ou
  `eslint-plugin-boundaries`) ou avec `dependency-cruiser` en CI. Une règle écrite seulement dans un README finit
  toujours par être contournée.
- **Pas de logique métier dans `shared/`.** On y met des composants génériques (`Button`, `Select`), des utilitaires
  (`formatEuro`) et le client HTTP. `BalanceCard` connaît la notion de « solde » : elle reste dans `features/wallet`.
- **Règle de trois :** un composant utilisé par une seule feature reste dans cette feature. On le déplace dans
  `shared/` quand une deuxième, et surtout une troisième, en a besoin. Mutualiser trop tôt crée des composants à
  vingt props pour couvrir des cas qui n'existent pas.
- **Une structure interne :** `shared/ui`, `shared/lib`, `shared/api`, et non un dossier plat de 80 fichiers.
- **Un responsable :** un fichier `CODEOWNERS` désigne qui relit les modifications de `shared/`, puisqu'elles
  touchent toutes les équipes.

### Monorepo
Avec pnpm workspaces, Turborepo ou Nx, quand **plusieurs applications** partagent du code : l'app salarié,
un back-office RH, un design system publié comme paquet. On gagne un versionnement cohérent, des refactorings en
une seule PR, et des builds et tests limités à ce qui a changé.

### Micro-frontends
Avec Module Federation ou single-spa, quand **plusieurs équipes doivent déployer indépendamment** des parties de
la même interface, ou pour migrer un vieux front morceau par morceau. Le coût est réel : dépendances dupliquées
ou à synchroniser (deux versions de React), cohérence visuelle plus difficile, performances, complexité des tests
de bout en bout.

**Par défaut**, un « monolithe modulaire » bien découpé par feature, comme Benefy, suffit jusqu'à plusieurs
équipes. Les micro-frontends résolvent d'abord un problème d'organisation, pas un problème technique.

---

## 2. « Redux, Zustand ou React Query : lequel, quand ? »

**Réponse courte :** ce n'est pas un choix entre les trois, parce qu'ils ne gèrent pas le même type d'état.

| Type d'état | Outil |
|---|---|
| Données venant du serveur (cache, synchronisation, rechargement) | **React Query** (ou RTK Query si on est déjà sur Redux) |
| État d'interface partagé, de taille modeste | **Zustand** (ou Context s'il change peu) |
| État client complexe, beaucoup d'actions, grande équipe, besoin de traçabilité | **Redux Toolkit** |
| Filtres partageables | L'**URL** |
| État d'un composant | `useState` |

Arguments à citer :
- Stocker des données serveur dans Redux ou Zustand oblige à recoder le cache, l'invalidation et les états
  de chargement.
- Redux apporte des conventions strictes et des DevTools puissants (rejouer les actions), utiles dans une grosse
  équipe, au prix de plus de code.
- Zustand est minimal, accessible hors de React et propose des sélecteurs fins.

Le ticket ARCH-1 te fait comparer Zustand et Redux sur le même code.

---

## 3. « Où gérez-vous le refresh token ? Que se passe-t-il si 5 requêtes reçoivent une 401 en même temps ? »

**Réponse courte :** le refresh token est dans un **cookie httpOnly**, géré par le backend. Côté front, le
rafraîchissement se fait à **un seul endroit**, le client HTTP, et il est **mutualisé** : les 5 requêtes attendent
le **même** appel de rafraîchissement, puis sont rejouées.

### Où stocker les tokens
- **Refresh token : cookie httpOnly, Secure, SameSite**, posé par le backend. Le JavaScript ne peut pas le lire,
  donc une faille XSS ne peut pas le voler. Avec Symfony, LexikJWTAuthenticationBundle génère les JWT, et un bundle
  de refresh token (par exemple `gesdinet/jwt-refresh-token-bundle`) gère le renouvellement.
- **Access token :** en mémoire (variable JavaScript), avec une durée de vie courte, ou lui aussi dans un cookie
  httpOnly. **Pas dans le `localStorage`**, contrairement à ce que fait Benefy pour simplifier : c'est un point
  d'amélioration à signaler toi-même en entretien.

### Le problème des 5 requêtes simultanées
Sans précaution, chaque requête qui reçoit une 401 lance son propre rafraîchissement : 5 appels à
`/token/refresh`. Si le backend fait de la **rotation** (chaque refresh token n'est valable qu'une fois), le premier
appel réussit et les 4 autres échouent avec un token déjà utilisé. Certains backends interprètent même cette
réutilisation comme un vol et invalident toute la session.

### La solution, appelée « single flight »
On garde la promesse de rafraîchissement en cours et on la partage :

```ts
// src/api/client.ts (version avec refresh)
let refreshPromise: Promise<void> | null = null;

function refreshOnce() {
  // Tous les appelants récupèrent LA MÊME promesse tant qu'elle n'est pas terminée
  refreshPromise ??= fetch('/api/token/refresh', { method: 'POST', credentials: 'include' })
    .then((res) => {
      if (!res.ok) throw new ApiError(401, 'SESSION_EXPIRED', 'Session expirée');
    })
    .finally(() => {
      refreshPromise = null;
    });
  return refreshPromise;
}

export async function apiFetch<T>(path: string, options: Options = {}, isRetry = false): Promise<T> {
  const res = await rawFetch(path, options);
  if (res.status === 401 && !isRetry && path !== '/token/refresh') {
    await refreshOnce();                       // les 5 requêtes attendent le même refresh
    return apiFetch<T>(path, options, true);   // puis chacune est rejouée UNE fois
  }
  // … gestion normale des erreurs
}
```

Points à mentionner :
- **Un seul rejeu** par requête (`isRetry`), et jamais de rafraîchissement sur l'appel `/token/refresh` lui-même :
  sinon, boucle infinie.
- **Si le rafraîchissement échoue :** déconnexion. Dans Benefy, le `QueryCache.onError` déconnecte dès la première
  401. Avec un refresh, il ne doit déconnecter **qu'après l'échec du rafraîchissement**.
- **Plusieurs onglets :** chaque onglet a sa propre variable, donc le problème revient à l'échelle des onglets.
  On le résout avec la Web Locks API (`navigator.locks.request('refresh', …)`) ou en synchronisant les onglets
  avec un `BroadcastChannel`.
- **Rafraîchissement proactif :** on peut aussi renouveler le token un peu avant son expiration, pour éviter
  la plupart des 401.

---

## 4. « Comment rendez-vous vos tests E2E stables en CI ? »

**Réponse courte :** on supprime toutes les sources de hasard (données, temps, réseau, ordre d'exécution), on
**attend des états** plutôt que des durées, et on traite un test instable comme un bug, pas comme une fatalité.

1. **Données déterministes et isolées.** Chaque test part d'un état connu : des données de mock avec une graine
   fixe (comme `mocks/data.ts`), ou une base de test réinitialisée avant chaque test. Aucun test ne dépend de
   l'ordre ou du résultat d'un autre, ce qui est indispensable pour les exécuter en parallèle.
2. **Jamais de `sleep` ni de `waitForTimeout`.** On utilise les **assertions qui attendent d'elles-mêmes**
   (`await expect(locator).toBeVisible()` réessaie jusqu'au timeout). On attend un état de l'interface,
   pas un nombre de millisecondes.
3. **Des sélecteurs robustes :** `getByRole` et `getByLabel` plutôt que des classes CSS ou `nth(3)`, qui cassent
   au moindre changement de mise en page.
4. **Un environnement figé.** Le fuseau horaire et la langue sont fixés dans la config (`timezoneId`, `locale`).
   L'horloge est contrôlée avec `page.clock` quand l'interface dépend de la date. Les animations sont désactivées.
   Le navigateur est épinglé, par exemple avec l'image Docker officielle de Playwright.
5. **Pas de dépendance à des services tiers.** Paiement, cartes ou analytics sont simulés avec `page.route()`,
   pour qu'une panne externe ne casse pas la CI.
6. **Un état de connexion réutilisé.** On se connecte une seule fois dans une étape de *setup*, puis on réutilise
   la session (`storageState`). C'est plus rapide, et il y a moins d'étapes susceptibles d'échouer.
7. **Les réessais uniquement en CI, et visibles.** `retries: 2` en CI, avec une trace enregistrée au premier
   réessai, ce que fait la config de Benefy. Un test qui ne passe qu'au deuxième essai est **signalé** et corrigé,
   pas ignoré. S'il bloque l'équipe, on le met en quarantaine (`test.fixme`) avec un ticket.
8. **Peu de tests E2E.** Ils couvrent les parcours critiques. Le reste est testé en intégration avec React Testing
   Library et MSW, plus rapides et plus stables.

---

## 5. « Différence entre `aria-label`, `aria-labelledby` et `aria-describedby` ? »

**Réponse courte :** les deux premiers donnent le **nom** de l'élément, le troisième ajoute une **description**.

- **`aria-label="Fermer"`** : le nom, écrit **directement en texte**. Il sert quand aucun texte visible n'existe,
  comme un bouton avec seulement une icône. Attention : il **remplace** le texte visible de l'élément pour les
  lecteurs d'écran.
- **`aria-labelledby="titre-id"`** : le nom est **pris dans un autre élément visible**, désigné par son `id`.
  Il est prioritaire sur `aria-label` et sur `<label>`. On le préfère, parce que le nom lu correspond à ce qui est
  affiché. Exemple dans Benefy : `BalanceCard` porte le nom de son `<h2>` « Repas ».
- **`aria-describedby="aide-id"`** : une **information complémentaire**, lue après le nom et le rôle : une consigne,
  un format attendu, un message d'erreur. Exemple dans Benefy : le formulaire de connexion décrit le compte de démo.

L'ordre de priorité du nom accessible est : `aria-labelledby`, puis `aria-label`, puis `<label>` (ou le contenu
texte), puis `title`. Et la règle générale : un `<label>` HTML natif vaut mieux que n'importe quel attribut ARIA.

---

## 6. « Comment injecter une config différente par environnement dans une image front déjà buildée ? »

**Réponse courte :** les variables `VITE_*` sont **figées dans le JavaScript au moment du build**. Pour respecter
le principe « on build une fois, on déploie partout » (la même image en recette et en production), la
configuration doit être lue **à l'exécution**, pas au build.

### Option 1 : pas de configuration du tout, grâce au reverse proxy
C'est souvent la meilleure. Le front appelle toujours `/api` (une URL relative, comme dans Benefy), et c'est nginx
qui transmet `/api` au bon backend selon l'environnement. L'image front est identique partout, seule la config
nginx change.

```nginx
location /api/ { proxy_pass ${API_UPSTREAM}; }
```

L'image officielle nginx remplace automatiquement les variables d'environnement dans les fichiers de
`/etc/nginx/templates/*.template` au démarrage du conteneur.

### Option 2 : un `config.json` généré au démarrage du conteneur
Pour les autres valeurs (URL d'un service tiers, activation d'une fonctionnalité, environnement Sentry) :

```sh
# docker-entrypoint : écrit la config à partir des variables d'environnement du conteneur
cat > /usr/share/nginx/html/config.json <<EOF
{ "apiUrl": "${API_URL}", "featureFlags": { "aiSearch": ${FEATURE_AI:-false} } }
EOF
```

```ts
// main.tsx : on charge la config avant de rendre l'app
const config = await fetch('/config.json', { cache: 'no-store' }).then((r) => r.json());
```

Il faut servir `config.json` avec `Cache-Control: no-cache`, comme le fait déjà le `nginx.conf` pour le service
worker de MSW.

### Option 3 : un script injecté dans `index.html`
`<script>window.__ENV__ = {...}</script>`, généré au démarrage. C'est une variante de l'option 2 qui évite une
requête supplémentaire.

### À éviter
Un build par environnement. C'est simple, mais l'image testée en recette n'est plus celle qui part en production.

Et rappel : **aucun secret** dans cette configuration, puisque tout ce qui arrive dans le navigateur est public.

---

## 7. « Comment feriez-vous un rebranding complet, ou une marque blanche par client, sans toucher aux composants ? »

**Réponse courte :** les composants n'utilisent que des **design tokens** nommés par leur rôle (`action`,
`marque`, `focus`), jamais des valeurs. Un rebranding revient alors à changer le fichier de tokens. Pour une
marque blanche **au runtime**, ces tokens doivent devenir des **variables CSS**, dont les valeurs sont chargées
selon le client.

### Rebranding (une seule marque, au build)
C'est le cas actuel de Benefy : tout passe par `src/styles/_tokens.scss` (§ 9 d'ARCHITECTURE.md). On modifie ce
fichier, on rebuild, et aucun composant ne change. Les tests ne cassent pas, puisqu'ils interrogent les rôles
accessibles et non les classes CSS.

### Marque blanche (plusieurs clients, une seule image)
Les tokens Sass sont figés à la compilation. Il faut donc :
1. **Deux niveaux de tokens.** Des tokens *primitifs* (`blue-700: #121a3e`) et des tokens *sémantiques*
   (`--color-action: var(--blue-700)`). Les composants ne connaissent que les sémantiques. Un client change la
   correspondance, sans toucher aux composants.
2. **Des variables CSS** : `:root { --color-action: … }`, surchargées par un attribut (`[data-theme='client-a']`)
   ou par une feuille de style propre au client, chargée au démarrage d'après la configuration runtime
   (`config.json`, voir § 6).
3. **Les éléments hors CSS** dans la même configuration : logo, favicon, nom affiché, police.

### Les pièges
- **Les fonctions de couleur Sass** (`darken()`, `rgba($color, …)`) ne fonctionnent pas sur une variable CSS,
  dont la valeur n'est connue qu'au runtime. On les remplace par `color-mix()`, ou par des tokens précalculés
  (`--color-action-hover`).
- **Le contraste** doit être vérifié pour **chaque** thème : un client qui choisit un jaune clair comme couleur
  d'action casse le contraste AA. On l'automatise : test de contraste sur les tokens, ou axe sur chaque thème.
- **La source de vérité** : en équipe, les tokens viennent souvent de Figma, exportés et transformés pour chaque
  plateforme (web, iOS, Android) par un outil comme *Style Dictionary*.
