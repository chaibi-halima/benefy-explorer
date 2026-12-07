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

## Outillage (questions posées pendant la session)

**14. « L'application s'affiche en blanc sur mon téléphone, ouverte via `http://<ip-du-pc>:5173`. Pourquoi ? »**
*Pistes : MSW, service worker, contexte sécurisé.*

**15. « À quoi sert `server.allowedHosts` dans Vite, et pourquoi ne pas mettre `true` ? »**
*Pistes : DNS rebinding.*
