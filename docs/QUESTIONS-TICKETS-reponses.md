# Réponses aux questions des tickets

Réponses aux questions de [QUESTIONS-TICKETS.md](QUESTIONS-TICKETS.md), formulées comme en entretien :
une réponse courte d'abord, puis les arguments, et le lien avec le code de Benefy.

---

## 1. « Pourquoi `useFavoritesStore((s) => s.isFavorite(id))` plutôt que `const { ids } = useFavoritesStore()` ? »

**Réponse courte :** Zustand re-rend un composant quand **la valeur renvoyée par son sélecteur** change
(comparaison `Object.is`). Un sélecteur qui renvoie un booléen ne re-rend que la carte dont le booléen change.
Sans sélecteur, le composant reçoit tout l'état et se re-rend à **chaque** modification du store : mettre un
favori re-rendrait les 23 cartes.

- **Les primitives sont stables** (`true === true`), les objets non. Un sélecteur qui construit un nouvel objet
  (`(s) => ({ a: s.a, b: s.b })`) renvoie une nouvelle référence à chaque appel : re-rendu à chaque changement,
  et en Zustand 5, une boucle infinie (« Maximum update depth exceeded »). La solution est `useShallow`, qui
  compare le contenu au lieu de la référence.
- **Les actions sont stables** : `useFavoritesStore((s) => s.toggle)` ne provoque jamais de re-rendu.
- **Nuance dans Benefy :** avant ARCH-1, `ExplorerPage` déstructurait `useExplorerStore()` sans sélecteur, ce qui
  était acceptable puisque la page utilisait presque tous les champs. Depuis la migration vers Redux Toolkit, elle
  lit un `useAppSelector` par champ : `useSelector` applique la même règle (`===`), et un objet construit dans le
  sélecteur ferait re-rendre la page à chaque action dispatchée (react-redux l'avertit en dev).
- **Comparaison avec un Context React :** tous les consommateurs d'un Context se re-rendent quand sa valeur change,
  sans sélecteur possible. C'est pour ça que Zustand et Redux s'appuient sur `useSyncExternalStore` avec des
  sélecteurs.
- **On mesure au lieu de supposer :** React DevTools, option « Highlight updates when components render », ou le
  Profiler (ticket PERF-2).

---

## 2. « Quand un élément qui a le focus disparaît du DOM, où va le focus, et comment le replacer ? »

**Réponse courte :** le focus retombe sur `<body>`. Au clavier, l'utilisateur perd sa position, souvent ramené en
haut de la page, et le lecteur d'écran n'annonce rien. Il faut **décider** où va le focus : sur l'élément
logiquement voisin, ou garder l'élément monté.

Les stratégies, de la plus simple à la plus élaborée :

1. **Ne pas démonter l'élément qui a le focus.** Dans EXP-3, le bouton « Charger plus » reste monté pendant le
   chargement et devient « Réessayer » en cas d'erreur, au lieu d'être remplacé par un loader.
2. **Déplacer le focus vers le voisin logique.** C'est ce que fait EXP-1 : retirer un favori en mode « Favoris
   uniquement » donne le focus au cœur de la carte suivante, sinon à la précédente, sinon à la bascule du filtre.
3. **Focaliser un conteneur ou un titre** (`tabIndex={-1}`) quand le contenu change entièrement : page détail
   d'EXP-2, fermeture d'une modale (retour au bouton qui l'a ouverte).
4. **Compléter par une annonce** dans une région `aria-live` (« Le Petit Bistrot retiré des favoris »).

**Implémentation dans Benefy :**
- Les boutons sont indexés par id dans une `Map` remplie par des callback refs : on ne dépend pas de la structure
  du DOM (`nextElementSibling`), qui casse au premier changement de balisage.
- Le focus est appliqué dans un `useEffect`, après le rendu, puisque l'élément cible doit exister. Le clic ne fait
  qu'enregistrer l'intention dans une ref (`pendingFocus`).
- Le test vérifie le comportement visible : `expect(bouton).toHaveFocus()` après une action **au clavier**.

---

## 3. « Votre compteur `aria-live` n'est jamais annoncé après une recherche. Pourquoi ? Et que change `keepPreviousData` ? »

**Réponse courte :** une région live n'est annoncée que si elle **existe déjà dans le DOM** quand son contenu
change. Dans Explorer, le compteur n'est rendu que si des données sont là. À chaque nouvelle recherche, la query
key change, les données repassent à `undefined`, le compteur est démonté, puis remonté avec son texte final : pour
le lecteur d'écran, c'est un nouvel élément, pas un changement, donc rien n'est annoncé.

**Corrections :**
- **Toujours monter la région live**, en dehors du rendu conditionnel, et ne changer que son texte.
- **Ou `placeholderData: keepPreviousData`** : pendant le chargement de la nouvelle recherche, React Query garde les
  anciennes données. Le compteur reste monté, seul son texte change, et l'annonce a lieu.
- **`aria-busy={isFetching}`** sur la région demande au lecteur d'écran d'attendre la fin du chargement avant
  d'annoncer, ce qui évite d'annoncer un résultat intermédiaire.

**Ce que `keepPreviousData` change pour l'UX :**
- ✅ Plus de « flash » (liste, loader, liste) ni de saut de mise en page à chaque frappe.
- ⚠️ L'utilisateur voit pendant un instant des résultats **périmés**. Il faut le signaler (opacité réduite grâce à
  `isPlaceholderData`, comme dans Opérations) et éviter qu'il agisse sur une donnée périmée.

*État dans Benefy : la page Opérations utilise déjà `keepPreviousData`. Pour Explorer, la correction est prévue
dans A11Y-1.*

---

## 4. Rebranding et marque blanche

Question d'architecture : réponse dans [ARCHITECTURE-reponses.md](ARCHITECTURE-reponses.md), § 7.

---

## 5. « Prefetch dans un `onMouseEnter` ou dans un loader de route : quelles différences ? »

**Réponse courte :** ils lancent la requête à des moments différents, et ils se **combinent**. Le prefetch au
survol prend de l'avance *avant* le clic ; le loader garantit que la requête part *dès* la navigation, quelle que
soit la façon d'arriver sur la page. Dans les deux cas, React Query reste la seule source de vérité.

```
survol ──── ~300 ms ──── clic ──── navigation ──── rendu de la page
  ▲                                   ▲                  ▲
prefetch au survol               loader de route    useQuery seul
```

**Prefetch au survol ou au focus** (ce que fait Benefy) :
- ✅ Le plus tôt possible : on gagne les 200 à 400 ms entre survol et clic, souvent assez pour que la page
  s'affiche sans loader.
- ✅ Simple : `useQueryClient()` dans le composant.
- ❌ Ne couvre que ce lien : ni l'URL tapée, ni le bouton Retour, ni un lien venu d'ailleurs.
- ❌ Pas de survol sur mobile : il faut `onTouchStart`, ou un préchargement quand la carte devient visible.
- ❌ Requêtes inutiles quand on survole sans cliquer, limitées par le `staleTime`.

**Loader de route :**
- ✅ Couvre toutes les façons d'arriver sur la page.
- ✅ Évite l'attente en cascade avec `lazy()` : le code de la page et les données se chargent **en parallèle**,
  au lieu de « code, rendu, puis requête ».
- ❌ Il faut donner le `queryClient` aux routes (une fonction `createRoutes(queryClient)` au lieu d'un tableau
  statique).
- ⚠️ Un loader qui attend `ensureQueryData` bloque la navigation jusqu'à la réponse. C'est un choix : pas de
  loader visible, mais une navigation qui « attend ».

**La réponse attendue d'un senior :** le loader remplit le cache (`ensureQueryData(merchantQuery(id))`), le
composant lit toujours avec `useQuery` ou `useSuspenseQuery` et **les mêmes `queryOptions`** ; le `staleTime`
évite la double requête. On ajoute le prefetch au survol, ou au toucher sur mobile, sur les liens les plus
fréquents. À citer : `<Link prefetch="intent">` de React Router en mode framework, et le préchargement natif de
TanStack Router.

---

## 6. « Pourquoi déplacer le focus sur le `<h1>` après une navigation dans une SPA ? »

**Réponse courte :** lors d'un vrai chargement de page, le navigateur remet le focus en haut du document et le
lecteur d'écran annonce le nouveau titre. Avec `history.pushState`, **rien de tout ça ne se produit** : le focus
reste sur le lien cliqué, qui n'existe souvent plus, et l'utilisateur non voyant ne sait pas que la page a changé.

- On place le focus sur le `<h1>` (`tabIndex={-1}` pour qu'il puisse le recevoir sans entrer dans l'ordre de
  tabulation). Le lecteur d'écran annonce alors le titre, et la tabulation suivante repart de là.
- **Dans Benefy :** le focus est déplacé **quand le titre apparaît** (données chargées ou écran 404), pas au
  montage, puisque la page commence par un loader. L'effet dépend de l'id chargé : un rechargement en arrière-plan
  ne vole pas le focus.
- Pas d'anneau de focus sur ce titre : il n'est pas activable, un anneau laisserait croire le contraire.
- **Compléments :** mettre à jour `document.title` (A11Y-1), et/ou annoncer le changement dans une région live
  globale. React Router ne le fait pas pour nous ; d'autres frameworks, comme Next.js, ont un « route announcer ».

---

## 7. « Comment rendre toute une carte cliquable quand elle contient déjà un bouton ? »

**Réponse courte :** pas en entourant la carte d'un `<a>` : un bouton dans un lien est du HTML invalide, et le
comportement au clavier et au lecteur d'écran devient imprévisible. On utilise un **« stretched link »** : le lien
est sur le titre, et son pseudo-élément `::after` en `position: absolute; inset: 0` couvre toute la carte. Les
autres contrôles passent au-dessus avec `position: relative; z-index: 1`.

- Le lecteur d'écran annonce un lien court et clair (« Le Petit Bistrot »), au lieu de tout le texte de la carte.
- Un seul arrêt de tabulation pour la navigation, plus un pour le cœur.
- L'anneau de focus est porté par la carte (`:has(.link:focus-visible)`), puisque c'est toute la carte qui est
  cliquable.
- **Limite :** on ne peut plus sélectionner le texte de la carte à la souris, puisque le lien le recouvre.
- **Alternative :** un `onClick` sur l'`<article>`. À éviter : pas de vrai lien, donc pas de clic du milieu, pas de
  « Ouvrir dans un nouvel onglet », et pas d'accès au clavier sans travail supplémentaire.

---

## 8. « Défilement infini ou pagination : comment choisir, et quels problèmes pose le défilement infini ? »

**Réponse courte :** pagination quand l'utilisateur **cherche ou compare** (il doit retrouver une position,
partager « la page 3 », atteindre le pied de page) ; défilement infini quand il **parcourt un flux** chronologique.
Le bouton « Charger plus » est le meilleur compromis pour l'accessibilité. Benefy combine les deux : chargement
automatique, et bouton toujours présent.

**Accessibilité :**
- **Contenu sous la liste inatteignable** : le pied de page recule à chaque chargement.
- **Focus perdu** si l'élément qui déclenche le chargement est remplacé par un loader (voir question 2).
- **Nouveaux contenus non annoncés :** il faut une région live (« 64 opérations · 20 affichées »), au sens du
  critère WCAG 4.1.3 (messages d'état).
- **Pas de contrôle** : avec un chargement purement automatique, l'utilisateur ne choisit pas de charger la suite.
  Le bouton le lui rend.

**Performance :**
- **DOM qui grossit sans limite :** des milliers de nœuds ralentissent le rendu et la mémoire. Solution :
  virtualiser la liste (`@tanstack/react-virtual`, ticket PERF-2), qui ne rend que les lignes visibles.
- **Invalidation coûteuse :** React Query recharge **toutes** les pages déjà chargées, une par une, par exemple
  après un transfert (WAL-1). L'option `maxPages` limite le nombre de pages gardées en cache.
- **Déclenchement :** `IntersectionObserver` plutôt qu'un écouteur `scroll`, qui se déclenche en continu sur le
  thread principal. Avec `rootMargin`, on charge un peu avant d'arriver en bas.

**UX :**
- **Retour arrière :** les données restent en cache (5 minutes par défaut), mais la position de défilement est
  perdue, sauf avec `<ScrollRestoration />` de React Router.
- **Pas de lien partageable** vers une position dans la liste.

**Le point qui distingue un senior : offset ou curseur.** Avec `?page=2&pageSize=10` (offset), si une opération
est ajoutée pendant que l'utilisateur fait défiler la liste, tout se décale d'un cran : la page 2 contient une
ligne déjà affichée (doublon), ou en saute une. Une pagination par **curseur** (`?after=t-20`, l'API renvoie
`nextCursor`) n'a pas ce problème ; `getNextPageParam` renvoie alors `lastPage.nextCursor`. L'API mockée de Benefy
utilise un offset : à signaler si le backend était à concevoir.

---

## 9. « Pourquoi `useInfiniteQuery` ne peut-il pas partager sa query key avec un `useQuery` sur le même endpoint ? »

**Réponse courte :** les deux n'enregistrent pas la même forme de données dans le cache. `useQuery` stocke la
réponse telle quelle (`{ items, page, total }`) ; `useInfiniteQuery` stocke `{ pages: [...], pageParams: [...] }`.
Avec la même clé, chaque hook lirait la donnée de l'autre et planterait (`data.pages` est `undefined`).

- **Dans Benefy :** l'accueil affiche les 5 dernières opérations avec `transactionKeys.list(...)`, la page
  Opérations utilise `transactionKeys.infinite(...)`.
- Les deux clés commencent par `['transactions']` : `invalidateQueries({ queryKey: transactionKeys.all })`
  invalide les deux d'un coup. C'est l'intérêt d'une *factory* de clés hiérarchique.
- `infiniteQueryOptions` (comme `queryOptions`) attache le type des données à la clé :
  `queryClient.getQueryData(options.queryKey)` est typé `InfiniteData<Paginated<Transaction>>`, sans annotation.

---

## 10. « Comment testez-vous un composant qui utilise `IntersectionObserver` avec Jest ? »

**Réponse courte :** jsdom ne calcule aucune mise en page, il ne fournit donc pas `IntersectionObserver`. On
installe un faux observateur qui enregistre les éléments observés, et le test déclenche l'intersection à la main,
dans `act()` puisque cela met à jour l'état React.

- **Dans Benefy :** `src/test/intersectionObserver.ts`, installé pour tous les tests dans `setup.ts`. Sinon, tout
  test qui rend la page Opérations plante, même s'il ne parle pas de défilement. Les observateurs sont remis à
  zéro après chaque test.
- Le test vérifie le **résultat visible** (« 20 affichées », 20 lignes), pas que `fetchNextPage` a été appelé.
- **Ce que ce test ne prouve pas :** la mise en page réelle (la sentinelle est-elle vraiment atteinte en
  défilant ?). C'est le rôle d'un test E2E ou d'une vérification dans un vrai navigateur.
- **Alternatives :** un mock dans chaque fichier de test (plus explicite, mais répété), ou une librairie comme
  `react-intersection-observer`, qui fournit ses propres utilitaires de test.

---

## 11. « Comment mettez-vous en place une mise à jour optimiste avec React Query, et quels en sont les pièges ? »

**Réponse courte :** dans `onMutate`, on annule les requêtes en cours sur la clé, on sauvegarde l'état du cache,
on écrit le nouvel état, et on renvoie la sauvegarde. Dans `onError`, on restaure cette sauvegarde. Dans
`onSettled`, on invalide pour se resynchroniser sur le serveur, qui reste la seule source de vérité.

```ts
onMutate: async (request, { client }) => {
  await client.cancelQueries({ queryKey: walletKeys.all });         // 1. annuler
  const previous = client.getQueryData(walletsQuery().queryKey);    // 2. sauvegarder
  if (previous) client.setQueryData(walletsQuery().queryKey, applyTransfer(previous, request)); // 3. écrire
  return { previous };                                              // 4. transmettre
},
onError: (_error, _request, onMutateResult, { client }) => {
  if (onMutateResult?.previous) client.setQueryData(walletsQuery().queryKey, onMutateResult.previous); // rollback
},
onSettled: (_data, _error, _request, _onMutateResult, { client }) =>
  client.invalidateQueries({ queryKey: walletKeys.all }),                                        // resynchroniser
```

**Les pièges :**
- **Oublier `cancelQueries`** : un refetch lancé juste avant (focus de la fenêtre, `staleTime` écoulé) arrive
  *après* la mise à jour optimiste et l'écrase avec l'ancienne valeur.
- **Invalider seulement dans `onSuccess`** : après un rollback, on revient à la sauvegarde, qui peut elle-même
  être périmée. `onSettled` resynchronise dans les deux cas.
- **Deux mutations en parallèle** : la seconde sauvegarde un état qui contient déjà la première. Si la première
  échoue, son rollback efface aussi la seconde. Solutions : empêcher le double envoi (Benefy ignore la
  soumission tant que `isPending`), mettre les mutations en file (`scope: { id: 'wallets' }`, qui les exécute
  une par une), ou ne pas invalider tant que d'autres mutations sont en cours (`isMutating()`).
- **Calcul faux côté client** : la mise à jour optimiste duplique une règle métier. Benefy calcule en centimes
  (`0.1 + 0.2 !== 0.3`) dans une fonction pure, `applyTransfer`, testable seule.
- **Les autres clés concernées** : les opérations changent aussi. On ne les invente pas côté client (id et date
  viennent du serveur), on se contente d'invalider `transactionKeys.all`.

**Alternative plus simple :** sans toucher au cache, le composant affiche `mutation.variables` tant que
`isPending`. Il n'y a pas de rollback à écrire, mais seul ce composant voit la mise à jour. Dans Benefy, les
cartes **et** le total doivent changer ensemble : il faut passer par le cache.

**Quand ne pas le faire :** quand l'échec est fréquent, ou quand l'utilisateur doit être **sûr** que l'action a
eu lieu (un paiement). Pour un vrai transfert d'argent, un état « en cours » puis une confirmation du serveur est
souvent préférable. Ici, l'optimisme est un exercice, sur des données de démonstration.

---

## 12. « Pourquoi valider un formulaire côté client si le serveur valide déjà ? »

**Réponse courte :** les deux n'ont pas le même rôle. La validation côté client sert l'**expérience** : un retour
immédiat, sans aller-retour réseau. La validation côté serveur sert la **sécurité et la cohérence** : c'est la
seule qui fait foi, puisque n'importe qui peut envoyer une requête sans passer par le formulaire.

- **Ce qui change entre l'affichage et l'envoi :** le solde a pu baisser depuis un autre onglet ou un paiement.
  Le client valide avec une donnée peut-être périmée ; seul le serveur connaît l'état réel. D'où le 422
  `INSUFFICIENT_FUNDS`, affiché sous le champ concerné, comme une erreur du client.
- **Les messages d'erreur** sont liés au champ (`aria-describedby`, `aria-invalid`) et annoncés (`role="alert"`),
  qu'ils viennent du client ou du serveur : pour l'utilisateur, la différence ne doit pas se voir.
- **Partager les règles** : avec un schéma (zod, ticket ARCH-3) commun au front et au back dans un monorepo, on
  écrit les règles une seule fois. Les règles qui dépendent de données serveur (solde) restent côté serveur.

---

## 13. « React Hook Form + Zod ou un simple `useState` pour un formulaire : comment choisissez-vous ? »

**Réponse courte :** pour 2 ou 3 champs, `useState` et une fonction de validation pure suffisent : pas de
dépendance, et tout est visible. Dès qu'il y a de la validation entre plusieurs champs, des erreurs serveur à
replacer sur les champs, beaucoup de champs ou des listes dynamiques, je passe à React Hook Form + Zod.

**Ce qu'apporte React Hook Form :**
- **Champs non contrôlés** (`register`) : la saisie ne re-rend pas tout le formulaire. Sur 3 champs, le gain est
  négligeable ; sur un formulaire de 40 champs, il se mesure.
- **Focus sur le premier champ en erreur** à la soumission (`shouldFocusError`, activé par défaut). C'est la bonne
  pratique d'accessibilité qu'on oublie le plus souvent à la main : elle manquait dans le `TransferForm` de WAL-1
  et FORM-1 l'a ajoutée.
- **Le moment de la validation** se configure : `onSubmit`, `onBlur`, `onTouched` (à la sortie du champ la
  première fois, puis à chaque frappe), `onChange`.
- **Les états du formulaire** : `isDirty` (prévenir avant de quitter une page modifiée), `touchedFields`,
  `isSubmitting`.
- **Les erreurs du serveur** se replacent sur un champ avec `setError('amount', { message })`, et s'affichent comme
  les autres.
- **Les listes dynamiques** (`useFieldArray`) : ajouter ou retirer des lignes, par exemple plusieurs bénéficiaires.

**Ce qu'apporte Zod :**
- **Une seule source de vérité** : le schéma décrit les règles **et** donne le type TypeScript (`z.infer`, ou
  `z.input` / `z.output` quand une transformation change le type, par exemple « 12,50 » → `12.5`).
- **Des règles entre champs** avec `.refine` (source ≠ destination), placées sur le bon champ avec `path`.
- **Un schéma réutilisable** : formulaire, validation des réponses de l'API (ticket ARCH-3), et backend si le code
  est partagé dans un monorepo.
- Les règles qui dépendent de données (le solde) passent par une fonction qui construit le schéma :
  `createTransferSchema(wallets)`.

**Ce que ça coûte :**
- Deux dépendances, et une abstraction à apprendre : `register` pour les champs natifs, `Controller` pour les
  composants contrôlés (sélecteur de date, combobox).
- Les composants du design system doivent transmettre leur `ref` pour fonctionner avec `register` (React 19 :
  `ref` est une prop ordinaire).

**Les autres options :**
- **`useActionState` de React 19** : le formulaire appelle une *action* ; React gère l'état « en cours » et le
  résultat. Pensé pour les Server Actions d'un framework ; la validation reste à écrire, souvent avec Zod.
- **Validation native** (`required`, `pattern`) : rapide pour un prototype, mais les messages et leur affichage
  dépendent du navigateur et sont peu personnalisables.

**À dire en entretien :** le choix dépend de la complexité du formulaire, pas d'une règle d'équipe appliquée
partout. Et quel que soit l'outil, les tests ne changent pas : ils vérifient ce que voit l'utilisateur (messages,
`aria-invalid`, aucune requête si invalide), pas la librairie utilisée.

---

## 14. « Comment relier correctement un libellé, une aide et un message d'erreur à un champ, et pourquoi générer les id avec `useId` ? »

**Réponse courte :** le libellé nomme le champ (`<label htmlFor={id}>`), l'aide et l'erreur le **décrivent**
(`aria-describedby="id-erreur id-aide"`), et `aria-invalid` signale l'erreur. Les id viennent de `useId` :
uniques même si le composant apparaît plusieurs fois, et identiques entre le rendu serveur et le client.

- **Nom ou description :** le lecteur d'écran lit le nom (« Montant »), puis le rôle, puis la description
  (« Montant supérieur au solde disponible »). Mettre l'erreur dans le libellé changerait le nom du champ, et
  casserait les tests et les commandes vocales qui l'utilisent.
- **Ordre dans `aria-describedby` :** l'erreur d'abord, puis l'aide, puis la valeur passée par l'appelant
  (le `TextField` de Benefy fusionne les trois au lieu d'écraser celle de l'appelant).
- **`role="alert"`** fait annoncer l'erreur dès qu'elle apparaît ; `aria-describedby` la fait relire quand on
  revient sur le champ. Les deux sont complémentaires.
- **Pourquoi pas un id écrit à la main** (`id="montant"`) : deux formulaires sur la même page auraient le même id,
  et `aria-describedby` pointerait vers le mauvais message. Un compteur maison, lui, diffère entre serveur et
  client (erreur d'hydratation) ; `useId` règle les deux problèmes.
- **Libellé masqué** (`hideLabel` pour la recherche d'Explorer) : le libellé reste dans le DOM, masqué
  visuellement (`.visually-hidden`), plutôt qu'un simple `placeholder`, qui disparaît à la saisie et n'est pas
  un nom fiable.

---

## 15. « `forwardRef` est-il encore nécessaire en React 19 ? Pourquoi un composant de design system doit-il transmettre sa `ref` ? »

**Réponse courte :** non. Depuis React 19, `ref` est une **prop ordinaire** pour les composants fonctions : on la
déclare dans les props et on la pose sur l'élément natif. `forwardRef` reste supporté mais sera déprécié.

- **Pourquoi transmettre la `ref` :** l'appelant a parfois besoin de l'élément DOM réel : donner le focus (le
  premier champ en erreur, le bouton « Favoris uniquement » dans Explorer), mesurer, faire défiler, ou brancher
  React Hook Form (`register` pose une `ref` sur l'`<input>` : c'est le prérequis de FORM-1).
- **Sur quel élément :** l'élément interactif (`<input>`, `<select>`, `<button>`), pas le conteneur `<div>` : c'est
  lui qu'on veut focaliser.
- **Autre nouveauté de React 19 :** une ref *callback* peut renvoyer une fonction de nettoyage, comme un effet.
- **En entretien :** citer la migration (un codemod existe) et préciser que la règle concerne les composants
  fonctions ; les composants classes gardent leur propre fonctionnement.

---

## 16. « Une story Storybook doit-elle montrer un état ou tester une interaction ? »

**Réponse courte :** les deux, mais **pas dans la même story**. Une story porte le nom de l'état qu'elle montre ;
si elle interagit, elle doit s'appeler comme l'interaction. Sinon la documentation ment.

- **Le cas de Benefy :** la story « Non favori » cliquait sur le cœur dans sa fonction `play`. Elle s'affichait donc
  en favori, avec l'anneau de focus du clic. Séparée en `NonFavori` (sans `play`) et `AjoutAuxFavoris` (avec
  `play`), chaque story dit vrai.
- **Une story d'état** sert de documentation, de référence pour les tests visuels (capture d'écran comparée) et
  de cas pour l'audit d'accessibilité.
- **Une story d'interaction** est un test de composant : la fonction `play` clique et vérifie (`expect`), exécutée
  par l'addon Vitest dans un vrai navigateur.
- **Ne pas dupliquer les tests RTL :** la page reste testée par Jest + RTL (vraies routes, MSW) ; la story teste
  le composant isolé. On garde dans Storybook ce qui profite d'un vrai navigateur (focus, styles, accessibilité).

---

## 17. « Votre API renvoie un champ dont le type a changé. Comment le front s'en aperçoit-il, et où placez-vous la validation ? »

**Réponse courte :** sans validation, il ne s'en aperçoit pas : `res.json() as T` est un mensonge au compilateur,
et l'erreur apparaît plus loin (« NaN € », plantage dans un composant). Je valide **une seule fois, à la
frontière réseau**, avec un schéma zod passé à `apiFetch` ; une réponse non conforme devient une `ApiError`
`INVALID_RESPONSE`, affichée par le chemin d'erreur habituel.

- **Où :** dans le client, pas dans chaque `queryFn` ni dans les composants : personne ne peut l'oublier, et le
  reste du code reçoit des données sûres.
- **Une seule source de vérité :** les types de `src/api/types.ts` sont déduits des schémas (`z.infer`). Le contrat
  ne peut plus diverger entre le type et la validation.
- **Réutilisation :** les mêmes schémas valident la sauvegarde du faux backend lue dans le `sessionStorage`, une
  autre source non fiable.
- **Coût :** quelques millisecondes pour des milliers d'objets, négligeable devant le réseau. Pour des listes
  énormes, on peut valider un échantillon, ou seulement en dev.
- **Ce qu'on ne valide pas :** le corps de nos propres requêtes (TypeScript suffit, c'est nous qui l'écrivons).
- **Pour aller plus loin :** générer les schémas depuis un contrat OpenAPI, ou partager les schémas avec le
  backend dans un monorepo.

---

## 18. « Peut-on mettre une clé d'API dans une variable `VITE_*` ? Pourquoi le `.env` est-il commité ? »

**Réponse courte :** non. Toute variable `VITE_*` est **remplacée par sa valeur dans le JavaScript au build** :
n'importe qui peut la lire dans les DevTools. Un secret reste côté serveur, et le front appelle une route
backend qui l'utilise (c'est le plan du ticket AI-2 pour un LLM).

- **`.env` commité :** il ne contient que des valeurs par défaut publiques (`VITE_API_URL=/api`,
  `VITE_USE_MOCKS=true`), nécessaires pour que le dev, la CI, les E2E et Docker fonctionnent sans étape manuelle.
- **`.env.local`**, ignoré par git, surcharge ces valeurs sur un poste. Vite charge aussi
  `.env.[mode]` (`.env.production`), du plus général au plus précis.
- **Validation au démarrage :** `parseEnv` refuse `VITE_USE_MOCKS=oui` ou une URL sans protocole, avec le nom de la
  variable. Une erreur de configuration se voit tout de suite, pas en production.
- **Limite :** les valeurs sont figées au build. Pour changer l'URL d'une image Docker déjà construite, il faut
  une configuration servie au runtime (`config.json`), cf. ARCHITECTURE.md § 8.

---

## 19. « Comment testez-vous avec Jest un module qui lit `import.meta.env` ? »

**Réponse courte :** je ne le fais pas lire `import.meta.env`. Jest (ici via SWC) exécute le code en CommonJS,
où `import.meta` n'existe pas. Un seul fichier lit la configuration (`main.tsx`, jamais importé par les tests)
et l'**injecte** : `parseEnv(import.meta.env)` puis `configureApi({ baseUrl })`.

- **Bénéfice principal :** c'est de l'injection de dépendances. `parseEnv` reçoit un objet et se teste avec de
  simples objets ; le client se configure dans le test pour vérifier qu'une URL absolue est bien utilisée.
- **Les alternatives :** un plugin Babel ou SWC qui remplace `import.meta.env`, ou un `moduleNameMapper` Jest
  vers un faux module de configuration. Elles marchent, mais ajoutent de la configuration pour contourner
  l'outil, et cachent la dépendance.
- **Vitest** comprend `import.meta.env` nativement : c'est un argument pour migrer de Jest vers Vitest dans un
  projet Vite.

---

## 20. « Champ contrôlé ou non contrôlé : pourquoi React Hook Form re-rend-il moins, et quand faut-il quand même un composant contrôlé ? »

**Réponse courte :** avec `register`, le champ est **non contrôlé** : sa valeur vit dans le DOM, et React Hook
Form la lit par la `ref`. Taper ne change aucun état React, donc rien ne se re-rend. Le formulaire ne se re-rend
que lorsqu'une valeur **lue** de `formState` change (ici les erreurs). Un composant dont l'API est
`value` + `onChange` (un `Select` typé, un sélecteur de date) reste contrôlé, via `Controller` ou `useController`.

- **Mesuré dans Benefy** (`<Profiler onRender>`, même scénario) : saisir « 200 » = 3 rendus avec `useState`,
  0 avec RHF ; corriger un montant = 6 contre 4 (seules les frappes qui changent l'erreur rendent) ; soumission
  valide = 4 contre 2. Détails dans `docs/adr/002-formulaires.md`.
- **Abonnement par proxy :** `formState` est un proxy ; RHF ne re-rend que pour les propriétés lues
  (`errors`, `isDirty`…). Lire `formState` entier « au cas où » annule le gain.
- **Contrôlé quand il le faut :** `Select` expose `onValueChange(value: T)` typé, pas un `onChange` d'événement.
  Plutôt que de dégrader son API pour `register`, `useController` fait le lien.
- **Relativiser :** sur 3 champs, l'écart est invisible. L'argument performance vaut pour les longs formulaires,
  et il se mesure avant d'être avancé.

**Lien avec Benefy :** `TransferForm.tsx` : `register('amount')` pour le montant, `useController` pour
« Depuis » et « Vers ».

---

## 21. « Le serveur refuse la saisie (422). Comment affichez-vous l'erreur, et où va le focus ? »

**Réponse courte :** sur le champ concerné, comme une erreur de validation : `setError('amount', { type: 'server',
message }, { shouldFocus: true })`. Le message est lié au champ (`aria-describedby`, `aria-invalid`,
`role="alert"`) et le focus y est placé, pour que l'utilisateur au clavier ou au lecteur d'écran sache quoi corriger.

- **Le bon champ :** le refus « solde insuffisant » porte sur le montant. Une erreur qui ne concerne aucun champ
  (réseau, trop de tentatives) va dans `root.server`, affichée en tête du formulaire, ou dans un toast global
  (ARCH-2).
- **`type: 'server'`** distingue l'erreur du serveur de celles du schéma, si on veut l'afficher autrement.
- **Effacement :** l'erreur disparaît dès que le champ est revalidé et correct (à la frappe suivante), sans code
  `clearError` à la main comme dans la version WAL-1.
- **Le serveur fait foi :** le solde a pu changer depuis un autre onglet ; la validation côté client n'est qu'un
  retour rapide (question 12).

**Lien avec Benefy :** `onError` du `mutate` dans `TransferForm.tsx`, testé par « place le focus sur le montant
quand le serveur le refuse ».

---

## 22. « Vous migrez un formulaire vers une autre librairie. Comment savez-vous que rien n'est cassé ? »

**Réponse courte :** par des tests qui décrivent le **comportement** et pas l'implémentation, écrits avant la
migration et **non modifiés** pendant. S'ils passent avant et après, le comportement est conservé.

- **Requêtes par rôle :** les tests WAL-1 utilisent `getByLabelText('Montant')`, `aria-invalid`, la description
  accessible, le nombre d'appels au serveur. Ils ne savent pas si l'état est un `useState` ou React Hook Form.
  Un test qui lirait l'état interne ou mockerait `useForm` aurait dû être réécrit, et n'aurait rien prouvé.
- **Tests d'abord pour le nouveau comportement :** focus sur le premier champ en erreur, validation à la sortie
  du champ, revalidation quand la source change. Ils échouaient sur l'ancienne version, pour la bonne raison.
- **Ils ont trouvé un vrai bug :** avec des `<Controller>`, le focus allait sur « Montant » au lieu de « Vers ».
  RHF suit l'**ordre d'enregistrement** des champs, pas celui du DOM, et `register('amount')` s'exécutait avant
  les `Controller`. Correction : `useController` en haut du composant, dans l'ordre de l'écran.
- **Compléments :** stories Storybook avec fonction `play` (et contrôle a11y), vérification au navigateur en
  390 px et 1280 px, mesure du bundle (+15,5 Ko gzip).

**Lien avec Benefy :** `WalletPage.test.tsx` (4 tests WAL-1 inchangés + 4 nouveaux), `transfer.test.ts`
(schéma), `docs/adr/002-formulaires.md`.

---

## 23. « Qu'attrape un Error Boundary, et que n'attrape-t-il pas ? »

**Réponse courte :** il attrape les exceptions levées **pendant le rendu** (et dans les méthodes de cycle de vie)
de ses enfants, et affiche une interface de secours à la place du sous-arbre. Il **n'attrape pas** les erreurs des
gestionnaires d'événements, du code asynchrone (`setTimeout`, promesses, `fetch`), ni celles du boundary lui-même.

- **Pourquoi :** une erreur dans un `onClick` n'empêche pas React d'afficher l'écran ; c'est au gestionnaire de la
  traiter (try/catch, état d'erreur). Une erreur de rendu, elle, laisserait un arbre incohérent : React démonte tout
  jusqu'au boundary le plus proche, ou toute l'application s'il n'y en a pas (écran blanc).
- **Erreurs réseau :** React Query les capture et les expose (`isError`) ; elles n'arrivent au boundary que si on le
  demande (`throwOnError`, ou `useSuspenseQuery`), avec `QueryErrorResetBoundary` pour réessayer.
- **Où les placer :** la granularité décide de ce qui reste utilisable. Un boundary par page garde la navigation ;
  un boundary autour d'un widget (« Dernières opérations ») garde le reste de la page.
- **Réinitialiser :** sans réinitialisation, le boundary reste en erreur. React Router l'efface à la navigation ;
  `react-error-boundary` propose `resetKeys` et `onReset`.
- **Journaliser :** en production, on envoie l'erreur à un outil de suivi (Sentry) ; à l'utilisateur, un message
  générique, sans détail technique.

**Lien avec Benefy :** `src/app/routes.tsx` (deux `errorElement`), `RouteErrorPage.tsx` (focus sur le titre),
testés dans `RouteErrorPage.test.tsx` en faisant planter la page Opérations avec `jest.mock`.

---

## 24. « Une mutation échoue : gérez-vous l'erreur dans le composant ou globalement ? »

**Réponse courte :** les deux, selon la **nature** de l'erreur. Un refus métier (422, « solde insuffisant ») est
affiché par le composant, au bon endroit (le champ). Une panne technique (réseau, 5xx) est traitée **une seule fois,
globalement**, par `MutationCache.onError` : un toast. Une 401 déconnecte, quelle que soit la requête.

- **Pourquoi global :** sans cela, chaque formulaire réécrit « le serveur ne répond pas », ou l'oublie. Le
  `MutationCache` est appelé pour toutes les mutations, **en plus** de leurs propres `onError` (le rollback
  optimiste continue de fonctionner).
- **Le message reste local :** chaque mutation le fournit dans `meta: { errorMessage }`, typé pour toute
  l'application par l'augmentation de `Register` (`mutationMeta`).
- **Pas de doublon :** une seule règle partagée, `isBusinessError` (4xx hors 401), décide : le composant affiche
  ces erreurs, le cache global les ignore.
- **Le piège corrigé :** avant ARCH-2, la 401 n'était traitée que dans `QueryCache` ; une session expirée pendant
  un transfert ne déconnectait pas.

**Lien avec Benefy :** `src/app/queryClient.ts`, `isBusinessError` dans `src/api/client.ts`, `meta` de `useTransfer`,
et les tests « erreurs globales » de `WalletPage.test.tsx` (500, réseau coupé, 422 sans toast, 401).

---

## 25. « Comment rendez-vous un toast accessible ? »

**Réponse courte :** le message s'insère dans une zone `aria-live` **déjà présente** dans le DOM, pour que le
lecteur d'écran l'annonce sans que le focus bouge. Une erreur reste affichée jusqu'à ce que l'utilisateur la ferme,
avec un bouton qui a un nom accessible.

- **Zone présente avant le message :** un lecteur d'écran surveille les zones live qu'il connaît. Une zone créée en
  même temps que son contenu est souvent ignorée. D'où le `<section aria-live>` toujours rendu, même vide.
- **`assertive` ou `polite` :** `assertive` interrompt la lecture en cours, pour une erreur ; `polite` attend, pour
  une confirmation (« Transfert effectué », en `role="status"` dans le formulaire).
- **Ne pas voler le focus :** l'utilisateur continue ce qu'il faisait ; le toast n'est pas une boîte de dialogue.
- **Pas de disparition automatique pour une erreur :** WCAG 2.2.1 (temps réglable) ; un message qui s'efface en
  5 s peut ne pas avoir été lu, ou vu par quelqu'un qui zoome sur une autre partie de l'écran.
- **Le reste :** bouton « Fermer la notification » de 44 px, l'erreur dite par le texte et pas seulement par la
  bordure rouge, pas de doublon si on clique deux fois, position qui ne masque pas la navigation mobile.

**Lien avec Benefy :** `src/shared/ui/Toaster.tsx` et `toastStore.ts` (Zustand : `show` est appelé hors composant,
depuis le `MutationCache`), testés dans `Toaster.test.tsx`.

---

## 26. « Visez-vous 80 % de couverture ? Que ne mesure pas ce chiffre ? »

**Réponse courte :** la couverture dit quelles lignes **ont été exécutées** pendant les tests, pas si leur
comportement **a été vérifié**. Un test sans assertion qui rend une page couvre des dizaines de lignes et ne prouve
rien. Je m'en sers comme d'un garde-fou contre les régressions (un seuil en CI), pas comme d'un objectif.

- **Ce qu'elle ne voit pas :** l'absence d'assertion, les cas limites des données (0, montant à 3 décimales, chaîne
  vide), l'ordre des événements, l'accessibilité, l'intégration avec le vrai backend.
- **Les branches avant les lignes :** 96 % des lignes mais 87 % des branches dans Benefy avant TEST-1 : les trous
  étaient des `if` jamais pris dans un sens, comme la règle de *retry* jamais testée (les tests la désactivent).
- **Loi de Goodhart :** quand une mesure devient un objectif, elle cesse d'être une bonne mesure. Imposer 80 %
  pousse à tester des getters et du code de composition plutôt que les règles métier.
- **Le seuil « cliquet » :** juste sous le niveau atteint (90/85/85/90 ici), remonté au fil du temps. Il empêche
  de *perdre* de la couverture, sans pousser à en gagner artificiellement. Plus strict là où le risque est
  concentré : 100 % des lignes de `src/api/`.

**Lien avec Benefy :** `coverageThreshold` dans `jest.config.cjs`, vérifié par la CI (`npm run test:coverage`).

---

## 27. « Comment savez-vous qu'un test sert à quelque chose ? »

**Réponse courte :** je le vois **échouer** quand le code est faux. Pour un nouveau comportement, c'est le test
écrit avant le code. Pour du code existant, je casse le code volontairement (une mutation) et je vérifie qu'un test
le détecte : c'est le principe des tests de mutation.

- **Dans TEST-1 :** les tests ajoutés décrivent un comportement existant (*tests de caractérisation*) : ils passent
  tout de suite, ce qui ne prouve rien. Quatre mutations à la main (paramètres vides envoyés, 401 vue comme refus
  métier, une tentative de plus, toasts en double) ont chacune fait échouer exactement un test.
- **Outillé :** Stryker génère des centaines de mutants (inverser une condition, changer `<` en `<=`, vider une
  fonction) et donne un *score de mutation*. Plus fiable que la couverture, mais long à exécuter : plutôt en nuit ou
  sur les modules critiques.
- **Signes d'un test inutile :** il passe quand on supprime le code testé, il vérifie un mock plutôt que le résultat,
  ou il recopie l'implémentation (même calcul dans le test et dans le code).

**Lien avec Benefy :** `src/api/client.test.ts`, `src/app/queryClient.test.ts`, `src/shared/ui/toastStore.test.ts`.

---

## 28. « Que faites-vous des fichiers qui faussent la mesure de couverture ? »

**Réponse courte :** je les sors du calcul quand ils sont testés **ailleurs** ou qu'ils ne contiennent pas de
logique, et je l'écris dans la configuration avec la raison. Je ne masque pas du code non testé pour atteindre un
chiffre.

- **Testés ailleurs :** les stories Storybook (0 % sous Jest, qui ne les exécute pas) faisaient passer Benefy de
  96 % à 77 %. Elles ont leur propre exécuteur (`npx storybook tools test run`). Les exclure est honnête ; fusionner
  les deux rapports de couverture serait l'option complète.
- **Sans logique :** points d'entrée (`main.tsx`), faux backend (`src/mocks/`), utilitaires de test.
- **Artefacts de mesure :** avec SWC, des lignes `export type … = z.infer<…>` apparaissent comme « non exécutées » :
  du code fantôme rattaché par la *source map*. D'où un seuil sur les **lignes** (100 %) plutôt que sur les
  instructions pour `src/api/`.
- **Code défensif inatteignable :** un repli pour le rendu serveur (`globalThis.location ?? …`). Plutôt le laisser
  non couvert et l'assumer que l'exclure avec `/* istanbul ignore next */`, qui finit par cacher de vrais trous.

**Lien avec Benefy :** `collectCoverageFrom` et `coverageThreshold` dans `jest.config.cjs`, avec leurs commentaires.

---

## 29. « Redux Toolkit, Zustand ou React Query : comment choisissez-vous ? »

**Réponse courte :** je sépare d'abord l'état **serveur** de l'état **client**. L'état serveur va dans React
Query : cache, refetch, déduplication, états de chargement. Pour l'état client qui reste, souvent petit,
Zustand par défaut ; Redux Toolkit quand plusieurs équipes écrivent dans un état volumineux et ont besoin de
conventions imposées et de traçabilité. La performance ne départage pas les deux : je l'ai mesuré.

- **La mesure :** même scénario au Profiler sur Explorer en Zustand puis en RTK (saisie, chip, favoris) :
  exactement le même nombre de rendus. Les deux reposent sur `useSyncExternalStore` et comparent le résultat
  du sélecteur avec `===`. Le piège est le même aussi : un sélecteur qui renvoie un nouvel objet fait re-rendre
  à chaque action (`useShallow` côté Zustand, un sélecteur par champ côté Redux).
- **Ce que coûte RTK :** +8,2 Ko gzip mesurés, et de la plomberie (`configureStore`, `<Provider>`, hooks
  typés, `dispatch(action())`).
- **Ce qu'il apporte :** actions nommées et reducers purs (testés sans React), devtools avec historique et
  time-travel, middlewares (journalisation, audit). Utile pour cadrer une grosse équipe, superflu pour cinq
  filtres.
- **Zustand gagne** quand il faut lire l'état hors de React (`useAuthStore.getState()` dans le client API ou
  dans `QueryCache.onError`), et quand on veut le moins de code possible.
- **Context seul** pour une valeur qui change rarement (thème, langue) : sans sélecteur, tous les consommateurs
  re-rendent à chaque changement.
- **Ne jamais** mettre des données serveur dans Redux ou Zustand : on réécrirait à la main cache, invalidation
  et états de chargement.

**Lien avec Benefy :** `docs/adr/001-state.md` (mesures, décision : Zustand par défaut, RTK limité à Explorer),
`src/features/explorer/explorerSlice.ts`, `src/app/store.ts`.

---

## 30. « Pourquoi une fabrique `makeStore(preloadedState)` plutôt qu'un store exporté une fois pour toutes ? »

**Réponse courte :** pour que chaque test, et chaque requête en rendu serveur, ait **son propre store**. Avec un
singleton, l'état d'un test fuit dans le suivant si on oublie un `reset()` ; avec une fabrique, un store neuf
est créé à chaque rendu, et `preloadedState` permet de partir directement de l'état voulu.

- **Tests :** `renderApp` crée un store neuf ; le `reset()` du `beforeEach` d'Explorer a disparu.
  `preloadedState` permet de partir d'un état donné (par exemple « Favoris uniquement » déjà actif) sans
  rejouer les clics ; dans Benefy, seul `store.test.ts` s'en sert pour l'instant.
- **Rendu serveur :** un module est partagé par toutes les requêtes du serveur Node ; un store singleton
  mélangerait l'état de deux utilisateurs. C'est pour ça que la doc de Redux (et celle de Next.js) recommande
  la fabrique.
- **Configuration :** la fabrique reçoit aussi des options. Benefy passe `devTools`, `false` par défaut, `true`
  seulement en dev (fourni par `main.tsx`) : `configureStore` les active sinon **aussi en production**.
- **Ce qu'on perd :** l'accès hors de React. Sans singleton, `store.getState()` n'est possible qu'avec
  l'instance, à transmettre explicitement. C'est pourquoi `authStore` et `toastStore`, lus dans `apiFetch` et
  `QueryCache.onError`, restent sous Zustand.
- **Pas réservé à Redux :** Zustand fait pareil avec `createStore` (`zustand/vanilla`) et un Context.

**Lien avec Benefy :** `makeStore` dans `src/app/store.ts`, `src/test/render.tsx`, `src/app/store.test.ts`
(devtools non branchés par défaut).

---

## 31. « Vous avez remplacé React Query par RTK Query sur une page. Qu'en retenez-vous ? »

**Réponse courte :** RTK Query est cohérent et bien typé, mais dans une application déjà sous React Query il
**double** la configuration transverse (401, retry, devtools, cache) sans rien apporter. Il se justifie dans
une application déjà sous Redux, pour n'avoir qu'un seul outil.

- **Brancher sur l'existant :** un `baseQuery` maison qui appelle `apiFetch` garde la base URL, le token,
  l'annulation et la validation zod. `fetchBaseQuery` les aurait réécrits.
- **Erreurs sérialisables :** RTK Query range l'erreur dans l'état Redux. Une instance d'`ApiError` n'y a pas
  sa place : elle devient un objet `{ status, code, message }`, et la page teste `isApiErrorPayload(error)`
  au lieu d'`instanceof`.
- **Deux endroits au lieu d'un :** la 401 était traitée une seule fois dans `QueryCache.onError` ; il a fallu un
  middleware Redux en plus. Les nouvelles tentatives sur 5xx n'existent pas par défaut dans RTK Query : écart
  noté dans l'ADR, pas corrigé.
- **Ce qui est agréable :** hooks générés (`useGetMerchantQuery`), clés de cache dérivées de l'endpoint (pas de
  factory à écrire), `usePrefetch` avec `ifOlderThan`.
- **Les tests :** les tests de la page n'ont pas bougé. Seuls ceux du préchargement lisaient le cache de React
  Query ; ils observent maintenant les requêtes reçues par MSW, ce qui les rend indépendants de la bibliothèque.
- **Coût :** +18,9 Ko gzip, React Query restant chargé pour le reste de l'application.

**Lien avec Benefy :** `src/features/explorer/merchantsApi.ts`, `src/api/rtkBaseQuery.ts`, middleware
`logoutOnUnauthorized` dans `src/app/store.ts`, section « Bonus » de `docs/adr/001-state.md`.

---

## 32. « `React.lazy` + `Suspense` ou la propriété `lazy` des routes : lequel choisissez-vous ? »

**Réponse courte :** avec un *data router* (`createBrowserRouter`), la propriété `lazy` de la route. Le router
télécharge le chunk **avant** de changer de page : l'ancienne reste affichée, sans flash de loader, et un
échec de chargement arrive dans l'`errorElement` de la route. Sans data router, ou pour un composant qui n'est
pas une page (une modale lourde, un graphique), `React.lazy` + `Suspense`.

- **Ce que `React.lazy` impose :** un export par défaut (`.then((m) => ({ default: m.Page }))` sinon), un
  `Suspense` pour le fallback, et un Error Boundary pour un chunk en échec. L'ancienne page disparaît dès le
  clic, remplacée par le fallback.
- **Le piège de `route.lazy` :** à la première visite (lien partagé, rechargement), le router n'a rien à
  afficher tant que le chunk n'est pas là. Il faut un `hydrateFallbackElement`, sinon page vide et
  avertissement.
- **La cascade :** le code de la page arrive, *puis* elle lance ses requêtes. `lazy` peut aussi renvoyer un
  `loader`, que le router lance en parallèle du code ; avec React Query, ce loader ferait un
  `ensureQueryData`.
- **Dans les tests :** le chargement du module passe à l'intérieur du premier test qui ouvre la page. Dans
  Benefy, le premier test d'Explorer dépassait parfois la seconde d'attente par défaut de `findBy`, avec la
  couverture et la suite en parallèle : `asyncUtilTimeout` passé à 3 s dans `src/test/setup.ts`.
- **Une panne contenue :** avec un import statique, un module cassé empêche toute l'application de démarrer ;
  avec un import dynamique, seule la route concernée affiche une erreur.

**Lien avec Benefy :** `src/app/routes.tsx`, testé par `routes.lazy.test.tsx` (fallback de première visite) et
`routes.lazy-error.test.tsx` (chunk en échec, les autres pages fonctionnent).

---

## 33. « Vous avez découpé le bundle par route, et le premier affichage n'est pas plus rapide. Pourquoi ? »

**Réponse courte :** un `import()` ne sort du bundle initial que le code que **personne d'autre n'importe**. Les
pages sont petites ; ce qui pèse, ce sont les bibliothèques partagées (React, router, cache de requêtes,
validation), et la première page en a besoin. Le découpage ajoute aussi des requêtes. Le gain se voit
surtout sur le temps d'exécution (TBT), et il grandit avec l'application.

- **Mesuré dans Benefy, sur `/login` :** 187 → 166 Ko de JS gzip au démarrage, TBT 250 → 170 ms, score
  88 → 90, mais FCP et LCP +0,1 s : on passe d'un fichier à six.
- **Les chunks partagés :** le bundler sort le code commun dans des chunks à part, chargés au démarrage. Leurs
  noms trompent : « States » contenait React Router, « types » contenait zod. Une carte du bundle
  (`rollup-plugin-visualizer`, `source-map-explorer`) évite de chercher au mauvais endroit.
- **Le coût des requêtes :** chaque chunk est un aller-retour. HTTP/2 le réduit (multiplexage), le
  `modulepreload` que Vite ajoute dans `index.html` les lance en parallèle. Trop de petits chunks finit par
  coûter plus qu'il ne rapporte.
- **Aller plus loin :** précharger la page suivante probable (l'accueil, pendant la saisie du mot de passe),
  alléger une bibliothèque (`zod/mini`), charger un reducer Redux à la demande, ou rendre côté serveur.

**Lien avec Benefy :** `docs/ARCHITECTURE.md` § 7 (tableau avant/après), `npm run analyze`, `loadWalletPage`.

---

## 34. « Lighthouse donne 42 en local, ou une page blanche. Que faites-vous ? »

**Réponse courte :** je vérifie d'abord les **conditions de mesure** avant de toucher au code. Sur le serveur de
dev, Benefy obtenait 42 (10 Mo de JS non minifié, un fichier par module) ; sur le build de prod, en fenêtre
privée, 91, sans changer une ligne.

- **Les bonnes conditions :** build de prod (`npm run build && npm run preview`), navigation privée (les
  extensions injectent du JS et Lighthouse le compte), plusieurs passages en gardant la médiane, et le même
  outil avant et après. Lighthouse en ligne de commande et le panneau DevTools ne donnent pas les mêmes
  valeurs absolues.
- **Lire les métriques, pas le score :** le score agrège FCP, LCP, TBT, CLS et Speed Index avec des
  pondérations ; c'est la métrique qui bouge qui dit ce qu'une optimisation a changé.
- **La page blanche :** l'option « Clear storage » vide le stockage et désinscrit les service workers avant
  l'audit. Une application qui attend un service worker avant de s'afficher (MSW ici) part donc à froid, et la
  session est perdue. Si la page reste blanche dans un navigateur neuf aussi, c'est un bug à chercher dans la
  console ; sinon, c'est l'état du profil (extension, service worker bloqué, onglet Network en « Offline »).
- **Labo et terrain :** Lighthouse simule un téléphone. Les vrais utilisateurs se mesurent avec les Web Vitals
  (bibliothèque `web-vitals`, rapport CrUX de Chrome).

**Lien avec Benefy :** `docs/ARCHITECTURE.md` § 7 ; `src/main.tsx` attend `worker.start()` avant de rendre.

---

## 35. « Un bouton « Réinitialiser » : toujours visible, affiché seulement si un filtre est actif, ou désactivé ? »

**Réponse courte :** toujours visible et toujours actif, sauf raison forte. Un bouton qui disparaît après le clic
fait perdre le focus clavier ; un bouton désactivé est souvent sauté au clavier et peu lisible. Le cliquer sans
filtre actif ne fait rien de grave.

- **Affiché seulement si utile :** interface plus légère, mais le bouton disparaît justement au moment où on le
  clique. Le focus repart alors en haut de la page (sur `body`) : il faut le replacer à la main, comme pour les
  favoris d'Explorer (question 2).
- **Désactivé :** un `<button disabled>` ne reçoit pas le focus, donc un utilisateur de lecteur d'écran qui
  parcourt au clavier ne sait même pas qu'il existe ; et le contraste d'un bouton désactivé n'est pas exigé
  par les WCAG, il est donc souvent illisible. Alternative : `aria-disabled="true"`, focusable, avec un
  message qui explique pourquoi.
- **Cohérence :** même règle et même libellé sur toutes les pages qui filtrent ; l'utilisateur cherche moins.
- **Le bouton dans l'état vide** reste utile en plus : c'est l'endroit où le regard se pose quand rien ne
  s'affiche.

**Lien avec Benefy :** `src/features/transactions/TransactionsPage.tsx` et `src/features/explorer/ExplorerPage.tsx`
(même schéma : `ghost` dans la barre, `secondary` dans l'état vide).

---

## 36. « Vos filtres sont dans l'URL. Que se passe-t-il avec un lien modifié à la main ou périmé ? »

**Réponse courte :** l'URL est une **entrée utilisateur**, au même titre qu'un champ de formulaire : je la valide
avant de m'en servir. Une valeur inconnue est ignorée (on retombe sur « Tous »), pour que l'écran et la requête
envoyée à l'API disent la même chose.

- **Le piège :** `params.get('kind') as TransactionKind` ne vérifie rien, c'est seulement une promesse faite à
  TypeScript. Avec `?kind=remboursement`, la liste affiche « Tous » (aucune option ne correspond), mais le filtre
  part à l'API : écran vide sans raison visible.
- **La correction :** `transactionKindSchema.safeParse(params.get('kind'))`, et `undefined` si ça échoue. Les
  schémas zod du contrat d'API servent déjà pour les réponses : ils servent aussi pour l'URL.
- **Nettoyer l'URL ou pas :** la corriger avec `setSearchParams(..., { replace: true })` évite de partager un
  lien faux, sans ajouter d'entrée à l'historique. La laisser est plus simple. Les deux se défendent, tant que
  l'écran ne ment pas.
- **Plus largement :** même règle pour un identifiant de route (`/explorer/:id` inconnu → page 404 dédiée), un
  numéro de page négatif, une valeur lue dans le `localStorage`.

**Lien avec Benefy :** bug trouvé pendant TX-1, corrigé en TX-2 : `readParam` dans
`src/features/transactions/TransactionsPage.tsx` (URL laissée telle quelle), schémas dans `src/api/types.ts`.

---

## 37. « Comment testez-vous un état vide que les données de test ne produisent pas ? »

**Réponse courte :** je force la réponse vide avec `server.use()` pour ce seul test, plutôt que de chercher une
combinaison de filtres qui tombe « vide par hasard » dans les données de mock.

- **Pourquoi pas les données :** dans Benefy, aucune combinaison de filtres n'est vide (la plus petite donne
  2 opérations). Et même s'il y en avait une, le test casserait au premier changement des données, sans rapport
  avec ce qu'il vérifie.
- **Comment :** le handler surchargé renvoie une page vide seulement si l'URL contient un filtre ; sinon il ne
  renvoie rien et MSW passe au handler par défaut. On peut ainsi vérifier **l'aller et le retour** : liste vide,
  clic sur « Effacer les filtres », retour des 64 opérations.
- **Durée de vie :** `server.resetHandlers()` dans le `afterEach` global : la surcharge ne fuit pas dans le test
  suivant.
- **Ce qui le rend lisible :** un commentaire d'une ligne au-dessus du `server.use`, qui dit ce qui est simulé et
  pourquoi.

**Lien avec Benefy :** test « propose d'effacer les filtres quand aucune opération ne correspond » dans
`src/features/transactions/TransactionsPage.test.tsx`.

---

## 38. « Le bouton qui a le focus va disparaître. Replacez-vous le focus dans le gestionnaire d'événement ou dans un `useEffect` ? »

**Réponse courte :** dans le gestionnaire, quand c'est possible. Au moment du clic, je sais *pourquoi* le bouton
va disparaître et où envoyer le focus ; si la cible existe déjà, je lui donne le focus tout de suite, avant que
React démonte le bouton. Un effet n'est utile que si la cible n'existe pas encore.

- **Le défaut :** quand l'élément qui a le focus est retiré du DOM, le focus retombe sur `<body>`. L'utilisateur
  au clavier repart du lien d'évitement ; le lecteur d'écran ne dit rien.
- **Dans le gestionnaire :** `resetFilters(); resetRef.current?.focus();`. « Réinitialiser » est toujours affiché :
  il reçoit le focus pendant que la liste vide est encore là, puis la liste revient. Aucun état à mémoriser.
- **Dans un effet :** il faut déduire après coup ce qui s'est passé (« la liste n'est plus vide, *et* c'est à
  cause du bouton »), donc mémoriser une intention dans une `ref` et la consommer. C'est ce que fait Explorer
  pour les favoris (question 2), parce que la carte voisine n'est connue qu'après la nouvelle réponse.
- **La cible :** un élément stable, qui fait la même action ou qui continue la tâche. Ici « Réinitialiser » ; pas
  le compteur, déjà annoncé par `aria-live` (il serait lu deux fois).
- **React 19 :** `ref` est une prop ordinaire. `Button` la déclare (`ref?: Ref<HTMLButtonElement>`), comme `Chip`.
- **Le test :** `expect(clear).not.toBeInTheDocument()` puis `expect(reset).toHaveFocus()` ; sans correctif, le
  focus reçu est `body`.

**Lien avec Benefy :** `clearFromEmptyState` dans `src/features/transactions/TransactionsPage.tsx` ; même
correctif dans Explorer en TX-3 (`clearAllFromEmptyState`, `clearOtherFiltersFromEmptyState`).

---

## 39. « Une liste est vide. Combien de messages différents faut-il prévoir ? »

**Réponse courte :** autant que de **raisons** d'être vide, parce que chaque raison appelle une action différente.
Au minimum deux : « il n'y a rien » (pas d'action, ou une action pour créer) et « vos filtres n'ont rien
trouvé » (effacer les filtres).

- **Le bug évité :** un seul message « Aucune opération ne correspond à ces filtres » s'affichait aussi sans
  filtre (nouveau compte), avec un bouton « Effacer les filtres » qui ne faisait rien.
- **Benefy, page Opérations :** avec un filtre valide, « … ces filtres » et le bouton ; sinon, « Aucune opération
  pour l'instant ».
- **Benefy, Explorer :** trois cas : aucun résultat (« Effacer les filtres »), aucun favori qui correspond aux
  autres filtres (« Effacer les autres filtres »), aucun favori du tout (explication, sans bouton).
- **Filtre invalide = pas de filtre :** la condition porte sur les filtres **validés**. Avec
  `?kind=remboursement`, aucun filtre n'est actif : sinon on proposerait d'effacer un filtre que l'écran n'affiche
  pas.
- **Les autres états** ne sont pas des listes vides : chargement (`Loader`), erreur (`ErrorState` avec
  « Réessayer »). Les confondre, c'est afficher « aucune opération » pendant une panne.

**Lien avec Benefy :** `hasFilters` dans `src/features/transactions/TransactionsPage.tsx`, `emptyState` dans
`src/features/explorer/ExplorerPage.tsx`.

---

## 40. « Une revue de code (humaine ou IA) trouve deux bugs dans une PR déjà mergée. Que faites-vous ? »

**Réponse courte :** je vérifie chaque remarque (est-ce vrai, est-ce grave ?), j'écris un test qui reproduit le
bug, puis je corrige dans la PR la plus proche du sujet, et je cherche le même défaut ailleurs. Je ne rouvre pas
la PR mergée : on corrige vers l'avant.

- **Vérifier d'abord :** une revue, surtout automatique, peut se tromper. Ici les deux remarques étaient justes :
  focus perdu sur `body` (scénario reproduit), message « ces filtres » sans filtre.
- **Le test avant le correctif :** il prouve le bug (`toHaveFocus` reçoit `body`) et empêche qu'il revienne.
- **Où corriger :** dans TX-2, parce qu'une des remarques dépendait de la validation des filtres (un filtre
  invalide n'est pas un filtre actif). Un correctif urgent en production irait dans sa propre PR.
- **Le même défaut ailleurs :** Explorer a le même état vide ; noté en TX-3, pour garder une PR par sujet.
- **La leçon :** les tests de TX-1 vérifiaient l'URL et la liste, pas le focus ni le cas sans filtre. Une
  vérification au clavier dans le navigateur ne passait pas non plus par l'état vide. La revue a regardé ce que
  les tests ne regardaient pas : c'est complémentaire, pas redondant.
- **Honnêteté :** la question d'entretien 35 décrivait déjà ce piège ; l'avoir écrit ne suffit pas à l'éviter.

**Lien avec Benefy :** cases « Revue de TX-1 » de TX-2 et ticket TX-3 dans `docs/BACKLOG.md`.

---

## 41. « Une action efface une partie des filtres et en garde une autre. Où mettez-vous le focus ? »

**Réponse courte :** sur le contrôle qui décrit **ce qui reste**. L'utilisateur entend alors l'état de la liste
(« Favoris uniquement, bouton bascule, enfoncé »), et un second appui sur Entrée ne détruit pas ce qu'il vient de
choisir de garder.

- **Le cas Benefy :** « Effacer les autres filtres » vide la recherche, la catégorie et l'avantage, mais garde
  « Favoris uniquement ». Si le focus allait sur « Réinitialiser », un second appui effacerait aussi les favoris :
  l'inverse de l'intention.
- **Ce que ça annonce :** une chip a `aria-pressed` ; le lecteur d'écran dit qu'elle est enfoncée. C'est la
  confirmation que l'action a gardé le bon filtre, sans message supplémentaire.
- **Cohérence ou cas par cas :** la règle commune est « un contrôle toujours affiché, lié à l'action ». Pour
  « Effacer les filtres », c'est « Réinitialiser » (même action) ; pour « Effacer les autres filtres », la bascule
  des favoris. Même règle, cibles différentes.
- **Réutilisation :** la chip était déjà la cible de repli quand on retire le dernier favori (`favoritesToggleRef`) :
  pas de nouvelle `ref`.

**Lien avec Benefy :** `clearOtherFiltersFromEmptyState` dans `src/features/explorer/ExplorerPage.tsx`, et son test
« replace le focus sur « Favoris uniquement » après « Effacer les autres filtres » ».

---

## 42. « Le même correctif s'applique à deux pages. Vous factorisez, ou vous le recopiez ? »

**Réponse courte :** à deux occurrences, je recopie, et je factorise à la troisième si la forme se confirme. Ici le
« correctif » tient en deux lignes (`action(); ref.current?.focus();`) et les cibles diffèrent : une abstraction
cacherait l'intention sans rien économiser.

- **Ce qui se répète vraiment :** une idée (« donner le focus à un élément stable avant que le bouton
  disparaisse »), pas du code. Le commentaire qui explique l'idée est plus utile qu'un hook.
- **Le risque de factoriser trop tôt :** un `useFocusAfter(action, targetRef)` ou un `EmptyStateAction` générique
  devrait gérer les deux cibles d'Explorer, puis le prochain cas particulier, avec des options : c'est la
  « mauvaise abstraction », plus coûteuse qu'un peu de duplication.
- **Quand factoriser :** quand le même bloc revient une troisième fois **à l'identique**, ou quand une règle doit
  être garantie partout (par exemple un `EmptyState` qui exigerait une cible de focus pour son bouton).
- **Ce qui protège sans factoriser :** les tests. Chaque page a son test de focus ; une régression est vue, même
  sans code partagé.

**Lien avec Benefy :** `clearFromEmptyState` (page Opérations) et `clearAllFromEmptyState` /
`clearOtherFiltersFromEmptyState` (Explorer).

---

## 43. « Votre capture d'écran montre une chip encore active après la réinitialisation. Bug ou artefact ? »

**Réponse courte :** je vérifie l'**état**, pas la couleur. `aria-pressed` valait `false` : la chip était seulement
survolée, parce que la souris de Playwright était restée dessus après le clic. Une fois la souris déplacée, la
capture était juste.

- **Pourquoi c'est trompeur :** l'état `:hover` d'une chip a un fond proche de l'état actif. Un outil
  d'automatisation clique au centre de l'élément et laisse la souris à cet endroit.
- **La bonne vérification :** l'attribut accessible (`aria-pressed`), ou un test (`toHaveAttribute('aria-pressed',
  'false')` existe déjà dans le test « Effacer les autres filtres »). La couleur n'est qu'une conséquence.
- **Pour des captures fiables :** `page.mouse.move(0, 0)` avant `screenshot()` ; dans les tests visuels, désactiver
  les animations et attendre la fin du chargement.
- **Le réflexe inverse aussi :** ne pas conclure « pas de bug » sans vérifier. Ici la vérification a pris une
  ligne.

**Lien avec Benefy :** vérification au navigateur de TX-3 (captures dans `.playwright-mcp/`, non commitées).

---

## 44. « L'application s'affiche en blanc sur mon téléphone, via `http://<ip-du-pc>:5173`. Pourquoi ? »

**Réponse courte :** le faux backend MSW fonctionne grâce à un **service worker**, et les navigateurs n'autorisent
les service workers que dans un **contexte sécurisé** : HTTPS, ou `localhost`. Sur une adresse IP en HTTP,
`worker.start()` échoue et `main.tsx` ne rend jamais l'application.

- **Solutions :**
  - USB + redirection de port depuis `chrome://inspect` : le téléphone ouvre `localhost:5173`, qui est sécurisé.
    En bonus, les DevTools du téléphone s'affichent sur le PC.
  - En Wi-Fi : le flag Chrome « Insecure origins treated as secure ».
  - Un tunnel HTTPS (cloudflared), qui expose cependant le serveur de dev sur Internet.
- **À retenir aussi :** plusieurs API demandent un contexte sécurisé : service workers, géolocalisation,
  presse-papiers, `crypto.subtle`.
- **Amélioration possible :** afficher un message d'erreur si `worker.start()` échoue, au lieu d'une page blanche.

---

## 45. « À quoi sert `server.allowedHosts` dans Vite, et pourquoi ne pas mettre `true` ? »

**Réponse courte :** Vite refuse les requêtes dont l'en-tête `Host` n'est ni `localhost` ni une adresse IP, pour
se protéger du **DNS rebinding**. `allowedHosts` ajoute des domaines de confiance, par exemple
`['.trycloudflare.com']` pour un tunnel.

- **Le DNS rebinding :** un site malveillant fait pointer son propre domaine vers `127.0.0.1`. Pour le navigateur,
  c'est toujours le même domaine, donc la *same-origin policy* ne bloque rien : le site peut lire les réponses du
  serveur de dev, donc ton code source. Vérifier l'en-tête `Host` déjoue l'attaque.
- **`allowedHosts: true`** désactive complètement cette protection. Une liste précise suffit.
- Ce réglage ne concerne que le serveur de **développement** : en production, l'application est servie par nginx.

---

## 46. « Comment voyez-vous ce qui se re-rend et ce que contient le cache dans une application React ? »

**Réponse courte :** avec deux outils de dev. **React DevTools** (extension du navigateur) pour l'arbre des
composants et les rendus, et les **React Query Devtools** pour le cache des données serveur. Je mesure avant
d'optimiser : pas de `memo` sans un enregistrement du Profiler qui montre un problème.

- **Onglet Components :** props, état et hooks de chaque composant, modifiables à la main. L'option « Highlight
  updates when components render » fait clignoter chaque composant qui se re-rend.
- **Onglet Profiler :** enregistre une interaction et montre chaque rendu, sa durée, et avec l'option « Record why
  each component rendered », sa cause (props, état, hook, parent). C'est l'outil des tickets FORM-1 (comparer les
  re-rendus de `useState` et de React Hook Form) et PERF-2 (prouver l'effet de `memo`).
- **React Query Devtools :** chaque query key, son état (*fresh*, *stale*, *fetching*, *inactive*), ses données,
  et des boutons pour invalider ou relancer. Idéal pour vérifier qu'une mutation invalide les bonnes clés.
  Dans Benefy, `<ReactQueryDevtools />` est dans `App.tsx` : le paquet ne l'inclut qu'en développement.
- **Limites :** en dev, `StrictMode` rend deux fois chaque composant, donc les durées sont gonflées ; on compare
  des versions entre elles. En production, les noms sont minifiés et le Profiler est désactivé, sauf avec un
  build de profiling.
- **État client :** Zustand et Redux Toolkit se suivent avec l'extension Redux DevTools (middleware `devtools`
  pour Zustand, intégré à `configureStore` pour RTK, cf. ARCH-1).

---

## 47. « Où le faux backend MSW est-il utilisé, et pourquoi MSW plutôt qu'un mock de `fetch` ? »

**Réponse courte :** les routes de l'API sont écrites une fois (`src/mocks/handlers.ts`, données dans `data.ts`), puis
branchées de deux façons : par un **service worker** dans le navigateur (`browser.ts`, démarré par `main.tsx` si
`VITE_USE_MOCKS=true` : dev et build des E2E), et par une **interception côté Node** dans Jest (`server.ts`, démarré
par `src/test/setup.ts`). Le code de l'application appelle le vrai `fetch` dans tous les cas.

- **Contre un mock de `fetch` :** le vrai `apiFetch` s'exécute (URL, en-têtes, token, validation zod, `ApiError`) ;
  un mock de `fetch` court-circuite justement ce qu'on veut tester, et colle au détail des appels.
- **Un cas par test :** `server.use(http.post(..., () => HttpResponse.json(..., { status: 500 })))` surcharge une
  route pour un seul test ; `resetHandlers()` et `resetMockData()` remettent tout à zéro après.
- **Strict en test :** `onUnhandledRequest: 'error'` fait échouer un test qui appelle une route non mockée.
- **Limites :** le service worker exige HTTPS ou `localhost` (question 44) ; Storybook n'est pas branché sur MSW
  (`msw-storybook-addon` le permettrait) ; les mocks peuvent diverger du vrai backend, d'où les schémas zod partagés.

**Lien avec Benefy :** `src/mocks/`, `src/main.tsx`, `src/test/setup.ts`, `playwright.config.ts` (build + preview).
