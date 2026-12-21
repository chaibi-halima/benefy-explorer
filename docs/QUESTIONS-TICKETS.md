# Questions d'entretien issues des tickets

Les questions soulevées en réalisant les tickets du [BACKLOG](BACKLOG.md). Les questions générales
d'architecture sont dans [ARCHITECTURE.md](ARCHITECTURE.md).

Pour t'entraîner : réponds à voix haute en deux minutes, *puis* compare avec
👉 **[QUESTIONS-TICKETS-reponses.md](QUESTIONS-TICKETS-reponses.md)**.

---

## EXP-1 : favoris commerçants

**1. « Pourquoi `useFavoritesStore((s) => s.isFavorite(id))` plutôt que `const { ids } = useFavoritesStore()` ? »**
*Pistes : quand un composant abonné à Zustand se re-rend-il ? Que se passe-t-il si le sélecteur renvoie un nouvel objet ?*

**2. « Quand un élément qui a le focus disparaît du DOM, où va le focus, et comment le replacer ? »**
*Pistes : retirer un favori en mode « Favoris uniquement » ; utilisateur au clavier ; lecteur d'écran.*

**3. « Votre compteur de résultats est en `aria-live`, mais un utilisateur de lecteur d'écran n'entend jamais le
nombre de résultats après une recherche. Pourquoi ? Et que change `placeholderData: keepPreviousData` pour l'UX
et pour l'accessibilité ? »**
*Pistes : à quel moment la région live existe-t-elle dans le DOM ?*

## UI-0 : thème visuel

**4. « Comment feriez-vous un rebranding complet, ou une marque blanche par client, sans toucher aux
composants ? »**
*Question de [ARCHITECTURE.md § 9](ARCHITECTURE.md) : réponse dans [ARCHITECTURE-reponses.md](ARCHITECTURE-reponses.md), § 7.*

## EXP-2 : page détail commerçant

**5. « Prefetch dans un `onMouseEnter` ou dans un loader de route : quelles différences ? »**
*Pistes : à quel moment part la requête ; mobile (pas de survol) ; accès direct par l'URL ; code splitting ;
qui a accès au `queryClient`.*

**6. « Pourquoi déplacer le focus sur le `<h1>` après une navigation dans une SPA ? »**
*Pistes : ce que fait le navigateur lors d'un vrai changement de page, et ce qu'il ne fait pas avec `pushState`.*

**7. « Comment rendre toute une carte cliquable quand elle contient déjà un bouton ? »**
*Pistes : pourquoi pas `<a>` autour de la carte ; « stretched link ».*

## EXP-3 : défilement infini des opérations

**8. « Défilement infini ou pagination : comment choisir, et quels problèmes d'accessibilité et de performance
pose le défilement infini ? »**
*Pistes : focus, contenu sous la liste, retour arrière, des milliers de lignes, données ajoutées pendant le
défilement.*

**9. « Pourquoi `useInfiniteQuery` ne peut-il pas partager sa query key avec un `useQuery` sur le même
endpoint ? »**
*Pistes : la forme des données dans le cache.*

**10. « Comment testez-vous un composant qui utilise `IntersectionObserver` avec Jest ? »**
*Pistes : ce que jsdom ne sait pas faire ; mock global ou par test ; `act()`.*

## WAL-1 : transfert entre soldes

**11. « Comment mettez-vous en place une mise à jour optimiste avec React Query, et quels en sont les
pièges ? »**
*Pistes : `cancelQueries`, rollback, `onSuccess` ou `onSettled`, deux mutations en parallèle, quand ne pas
le faire.*

**12. « Pourquoi valider un formulaire côté client si le serveur valide déjà ? »**
*Pistes : qui fait foi ; ce qui peut changer entre l'affichage et l'envoi.*

**13. « React Hook Form + Zod ou un simple `useState` pour un formulaire : comment choisissez-vous ? »**
*Pistes : nombre de champs, validation entre champs, erreurs serveur, focus sur l'erreur, re-rendus,
réutilisation du schéma (pratique : ticket FORM-1).*

## UI-1 : design system minimal

**14. « Comment relier correctement un libellé, une aide et un message d'erreur à un champ, et pourquoi générer
les id avec `useId` ? »**
*Pistes : `<label htmlFor>`, `aria-describedby`, `aria-invalid`, `role="alert"`, id uniques et rendu serveur.*

**15. « `forwardRef` est-il encore nécessaire en React 19 ? Pourquoi un composant de design system doit-il
transmettre sa `ref` ? »**
*Pistes : `ref` comme prop ordinaire, focus, librairies de formulaires, mesure du DOM.*

**16. « Une story Storybook doit-elle montrer un état ou tester une interaction ? »**
*Pistes : la story « Non favori » qui s'affichait en favori ; documentation, tests visuels, fonction `play`.*

## ARCH-3 : variables d'environnement et validation des réponses

**17. « Votre API renvoie un champ dont le type a changé. Comment le front s'en aperçoit-il, et où placez-vous
la validation ? »**
*Pistes : frontière réseau, `as T`, zod comme source des types, erreur explicite, coût.*

**18. « Peut-on mettre une clé d'API dans une variable `VITE_*` ? Pourquoi le `.env` est-il commité ? »**
*Pistes : ce qui finit dans le bundle, `.env` et `.env.local`, secrets côté serveur.*

**19. « Comment testez-vous avec Jest un module qui lit `import.meta.env` ? »**
*Pistes : CommonJS, injection de la configuration, un seul point de lecture.*

## FORM-1 : React Hook Form + Zod

**20. « Champ contrôlé ou non contrôlé : pourquoi React Hook Form re-rend-il moins, et quand faut-il quand même
un composant contrôlé ? »**
*Pistes : `register` et la `ref`, abonnement à `formState`, `Controller` / `useController`, mesure au Profiler.*

**21. « Le serveur refuse la saisie (422). Comment affichez-vous l'erreur, et où va le focus ? »**
*Pistes : `setError` avec `type: 'server'`, `shouldFocus`, erreur de champ ou `root`, effacement à la correction.*

**22. « Vous migrez un formulaire vers une autre librairie. Comment savez-vous que rien n'est cassé ? »**
*Pistes : tests WAL-1 inchangés, requêtes par rôle, le bug d'ordre du focus trouvé par un test.*

## ARCH-2 : Error Boundary et gestion d'erreurs globale

**23. « Qu'attrape un Error Boundary, et que n'attrape-t-il pas ? »**
*Pistes : erreurs de rendu, gestionnaires d'événements, code asynchrone, `errorElement`, `throwOnError`, réinitialisation.*

**24. « Une mutation échoue : gérez-vous l'erreur dans le composant ou globalement ? »**
*Pistes : `MutationCache.onError`, `meta`, refus métier ou panne technique, 401 traitée une seule fois, pas de doublon.*

**25. « Comment rendez-vous un toast accessible ? »**
*Pistes : zone `aria-live` présente avant le message, `assertive` ou `polite`, focus non déplacé, pas de délai
pour une erreur (WCAG 2.2.1).*

## TEST-1 : couverture de tests

**26. « Visez-vous 80 % de couverture ? Que ne mesure pas ce chiffre ? »**
*Pistes : ligne exécutée ≠ comportement vérifié, assertions, branches, seuil « cliquet », loi de Goodhart.*

**27. « Comment savez-vous qu'un test sert à quelque chose ? »**
*Pistes : le voir échouer, tests de mutation (Stryker), tests de caractérisation sur du code existant.*

**28. « Que faites-vous des fichiers qui faussent la mesure de couverture ? »**
*Pistes : stories testées ailleurs, code de composition, artefacts de source maps, seuil par dossier, `istanbul ignore`.*

## ARCH-1 : migrer un store vers Redux Toolkit

**29. « Redux Toolkit, Zustand ou React Query : comment choisissez-vous ? »**
*Pistes : état serveur ou état client, ce qu'il reste d'état client une fois React Query en place, nombre
d'équipes, conventions imposées, devtools, accès hors de React, poids mesuré, rendus identiques au Profiler.*

**30. « Pourquoi une fabrique `makeStore(preloadedState)` plutôt qu'un store exporté une fois pour
toutes ? »**
*Pistes : un store neuf par test, `reset()` oublié, état de départ choisi, rendu serveur (une requête = un
store), ce qu'on perd : `getState()` hors de React.*

**31. « Vous avez remplacé React Query par RTK Query sur une page. Qu'en retenez-vous ? »**
*Pistes : `baseQuery` branché sur le client existant, erreurs sérialisables, 401 et retry traités à deux
endroits, tests qui observent le réseau plutôt que le cache, quand RTK Query se justifie.*

## PERF-1 : code splitting

**32. « `React.lazy` + `Suspense` ou la propriété `lazy` des routes : lequel choisissez-vous ? »**
*Pistes : data router ou non, ancienne page affichée pendant le chargement, chunk en échec et `errorElement`,
exports nommés, fallback de première visite, cascade code puis données.*

**33. « Vous avez découpé le bundle par route, et le premier affichage n'est pas plus rapide. Pourquoi ? »**
*Pistes : chunks partagés, ce que personne d'autre n'importe, une requête par chunk, HTTP/2, TBT contre FCP,
préchargement, carte du bundle.*

**34. « Lighthouse donne 42 en local, ou une page blanche. Que faites-vous ? »**
*Pistes : serveur de dev ou build de prod, extensions, médiane de plusieurs passages, même outil avant et après,
« Clear storage », données de labo et de terrain.*

## TX-1 : réinitialiser les filtres des opérations

**35. « Un bouton « Réinitialiser » : toujours visible, affiché seulement si un filtre est actif, ou
désactivé ? »**
*Pistes : où va le focus quand le bouton disparaît, bouton désactivé et clavier, contraste, cohérence entre les
pages.*

**36. « Vos filtres sont dans l'URL. Que se passe-t-il avec un lien modifié à la main ou périmé ? »**
*Pistes : `as` ne vérifie rien, l'URL est une entrée utilisateur, zod, valeur ignorée ou URL nettoyée, ce que
l'écran affiche et ce qui part à l'API.*

**37. « Comment testez-vous un état vide que les données de test ne produisent pas ? »**
*Pistes : `server.use` pour un seul test, ne pas dépendre d'une combinaison « vide par hasard », laisser
répondre le handler par défaut.*

## TX-2 : valider les filtres lus dans l'URL

**38. « Le bouton qui a le focus va disparaître. Replacez-vous le focus dans le gestionnaire d'événement ou
dans un `useEffect` ? »**
*Pistes : l'élément cible existe déjà au moment du clic, un effet doit deviner pourquoi l'interface a changé,
`ref` comme prop en React 19, test avec `toHaveFocus`.*

**39. « Une liste est vide. Combien de messages différents faut-il prévoir ? »**
*Pistes : aucune donnée ou aucun résultat pour ces filtres, un bouton qui ne fait rien, les trois cas
d'Explorer, filtre invalide = pas de filtre.*

**40. « Une revue de code (humaine ou IA) trouve deux bugs dans une PR déjà mergée. Que faites-vous ? »**
*Pistes : vérifier avant de corriger, test qui reproduit d'abord, ticket existant ou nouveau, même défaut
ailleurs (Explorer → TX-3), ce que la revue a vu et pas les tests.*

## TX-3 : focus perdu après « Effacer les filtres » dans Explorer

**41. « Une action efface une partie des filtres et en garde une autre. Où mettez-vous le focus ? »**
*Pistes : le contrôle qui décrit ce qui reste, ce que ferait un second appui sur Entrée, `aria-pressed`
annoncé, cohérence ou cas par cas.*

**42. « Le même correctif s'applique à deux pages. Vous factorisez, ou vous le recopiez ? »**
*Pistes : deux occurrences et des cibles différentes, règle de trois, un hook `useFocusAfter` qui cache
l'intention, duplication ou mauvaise abstraction.*

**43. « Votre capture d'écran montre une chip encore active après la réinitialisation. Bug ou artefact ? »**
*Pistes : `:hover` laissé par la souris de l'outil, vérifier l'état accessible (`aria-pressed`) plutôt que la
couleur, déplacer la souris avant la capture.*

## Outillage (questions posées pendant la session)

**44. « L'application s'affiche en blanc sur mon téléphone, ouverte via `http://<ip-du-pc>:5173`. Pourquoi ? »**
*Pistes : MSW, service worker, contexte sécurisé.*

**45. « À quoi sert `server.allowedHosts` dans Vite, et pourquoi ne pas mettre `true` ? »**
*Pistes : DNS rebinding.*

**46. « Comment voyez-vous ce qui se re-rend et ce que contient le cache dans une application React ? »**
*Pistes : React DevTools (Components, Profiler, « Highlight updates »), React Query Devtools, dev ou prod.*

**47. « Où le faux backend MSW est-il utilisé, et pourquoi MSW plutôt qu'un mock de `fetch` ? »**
*Pistes : `handlers.ts` partagé, service worker (dev, E2E) ou interception Node (Jest), `server.use()`, Storybook.*
