# ADR 002 : formulaires avec React Hook Form + Zod

- **Statut** : accepté (FORM-1)
- **Contexte** : `TransferForm` (WAL-1) gérait ses champs avec `useState` et une fonction `validateTransfer`
  écrite à la main. FORM-1 le migre vers `useForm` + `zodResolver` pour comparer les deux approches.

## Décision

Les formulaires qui ont des règles de validation passent par **React Hook Form** (RHF), avec un
**schéma Zod** pour les règles, résolu par `zodResolver`. Les types du formulaire sont déduits du schéma :
`z.input` pour la saisie (montant en texte, « 12,50 »), `z.output` pour l'envoi (montant en nombre),
passés à `useForm<Input, unknown, Output>`.

Un champ de recherche ou un filtre isolé, sans règle, reste un simple `useState`.

## Comparaison mesurée

Mesure faite avec un `<Profiler onRender>` autour de `TransferForm` (test Jest temporaire, même scénario
sur les deux versions). Chiffres = nombre de rendus du formulaire.

| Scénario | `useState` (WAL-1) | RHF + Zod (FORM-1) |
|---|---|---|
| Saisir « 200 » (3 touches) | 3 | **0** |
| Soumettre (montant invalide) | 1 | 1 |
| Corriger : effacer + « 12,50 » (6 actions) | 6 | **4** |
| Soumettre (valide) jusqu'au succès | 4 | **2** |

- **Pourquoi moins de rendus** : le champ Montant n'est plus contrôlé (`register` lit la valeur dans le DOM
  via la `ref`). RHF ne déclenche un rendu que lorsqu'une valeur *lue* de `formState` change : ici, les
  erreurs. Pendant la correction, seules les frappes qui font apparaître ou disparaître une erreur rendent.
- **Relativiser** : sur un formulaire de 3 champs, 3 rendus de plus sont invisibles. L'écart compte sur un
  long formulaire (dizaines de champs, composants lourds) ou sur un appareil lent. On mesure avant
  d'invoquer la performance comme argument.

| Critère | `useState` | RHF + Zod |
|---|---|---|
| Lignes (formulaire + règles) | 113 + 25 = 138 | 118 + 35 = 153 |
| Code « de plomberie » | `clearError` à chaque `onChange`, `transfer.reset()`, erreurs serveur et client fusionnées à la main | aucun : l'erreur d'un champ disparaît quand il redevient valide, erreur serveur comprise (`setError`) |
| Règles | fonction impérative, résultat non typé | schéma déclaratif, types du formulaire déduits (`z.infer`), réutilisable côté serveur |
| Validation au premier passage | à écrire (`onBlur` + état « touché » par champ) | une option : `mode: 'onTouched'` |
| Focus sur le 1er champ en erreur | à écrire | par défaut (`shouldFocusError`), et `setError(..., { shouldFocus: true })` pour le 422 |
| Composants contrôlés (`Select`) | naturels | via `useController` (ou `<Controller>`) |
| Poids du bundle (mesuré, `vite build`) | 465,8 Ko (144,2 Ko gzip) | 510,3 Ko (**159,6 Ko gzip, +15,5 Ko**) : `react-hook-form` + `@hookform/resolvers` |

Le nombre de lignes ne baisse pas : on a supprimé la plomberie mais ajouté les deux `useController` et les
commentaires. Le gain est dans ce qu'on n'a **plus à écrire ni à tester** pour chaque nouveau formulaire.

## Accessibilité

Inchangée côté balisage : `TextField` et `Select` (UI-1) gèrent toujours `aria-invalid`,
`aria-describedby` et `role="alert"`. RHF apporte le **déplacement du focus** sur le premier champ en
erreur (critère RGAA 11.10 / WCAG 3.3.1 : l'erreur est signalée là où l'utilisateur se trouve).

Piège rencontré : RHF place le focus **dans l'ordre d'enregistrement des champs**, pas dans l'ordre du DOM.
Avec des `<Controller>` dans le JSX, `register('amount')` s'exécutait avant eux (il est évalué pendant le
rendu du parent) et le focus allait sur « Montant » au lieu de « Vers ». Les `useController` sont donc
appelés en haut du composant, dans l'ordre de l'écran. Un test le vérifie.

## Quand choisir quoi

- **`useState`** : 1 ou 2 champs sans règle (recherche, filtre), ou un formulaire jetable.
- **RHF + Zod** : plusieurs champs avec des règles, des erreurs serveur à placer sur un champ, une
  validation au premier passage, ou un schéma à partager avec le backend.
- **Formik** : à éviter pour un nouveau code (composants contrôlés, rendus à chaque frappe, moins maintenu).
- **Actions de formulaire React 19** (`useActionState`) : intéressantes pour un formulaire progressif
  rendu côté serveur ; elles ne fournissent pas la validation par champ, qu'il faut toujours écrire.

## Conséquences

- +15,5 Ko gzip dans le bundle unique, donc chargés même par les pages sans formulaire (Explorer,
  Opérations) : le code splitting par route (PERF-1) les réservera à l'Accueil.

- Les tests de WAL-1 n'ont **pas été modifiés** et passent : ils décrivent le comportement par les rôles
  accessibles, pas l'implémentation. C'est ce qui a rendu la migration sûre.
- `validateTransfer` est remplacée par `createTransferSchema(wallets)`, une fonction et non un schéma figé :
  la règle « solde suffisant » dépend des soldes reçus.
