import { useInfiniteQuery } from '@tanstack/react-query';
import { useRef } from 'react';
import { useSearchParams } from 'react-router-dom';
import type { z } from 'zod';
import { benefitTypeSchema, transactionKindSchema, type BenefitType, type TransactionKind } from '@/api/types';
import { useIntersection } from '@/shared/lib/useIntersection';
import { Button } from '@/shared/ui/Button';
import { benefitLabels } from '@/shared/ui/BenefitBadge';
import { Select, type SelectOption } from '@/shared/ui/Select';
import { EmptyState, ErrorState, Loader } from '@/shared/ui/States';
import { transactionsInfiniteQuery } from './api';
import { TransactionRow } from './TransactionRow';
import listStyles from './TransactionList.module.scss';
import styles from './TransactionsPage.module.scss';

/**
 * Les filtres vivent dans l'URL (useSearchParams) : partageables, conservés au refresh,
 * et compatibles avec le bouton "précédent" du navigateur. La position dans la liste
 * (nombre de pages chargées), elle, n'y est pas : elle n'a pas de sens à partager.
 */
const benefitOptions: SelectOption<BenefitType | ''>[] = [
  { value: '', label: 'Tous' },
  ...(Object.keys(benefitLabels) as BenefitType[]).map((b) => ({ value: b, label: benefitLabels[b] })),
];
const kindOptions: SelectOption<TransactionKind | ''>[] = [
  { value: '', label: 'Tous' },
  { value: 'debit', label: 'Dépenses' },
  { value: 'credit', label: 'Chargements' },
];

/**
 * L'URL est une entrée utilisateur (lien modifié à la main ou périmé) : une valeur inconnue est ignorée,
 * pour que les listes et la requête envoyée à l'API disent la même chose. L'URL n'est pas réécrite.
 */
function readParam<T>(schema: z.ZodType<T>, value: string | null): T | undefined {
  const result = schema.safeParse(value);
  return result.success ? result.data : undefined;
}

export function TransactionsPage() {
  const [params, setParams] = useSearchParams();
  const benefit = readParam(benefitTypeSchema, params.get('benefit'));
  const kind = readParam(transactionKindSchema, params.get('kind'));
  const hasFilters = Boolean(benefit || kind);
  const resetRef = useRef<HTMLButtonElement>(null);

  const {
    data,
    isPending,
    isError,
    isFetchNextPageError,
    isPlaceholderData,
    hasNextPage,
    isFetchingNextPage,
    fetchNextPage,
    refetch,
  } = useInfiniteQuery(transactionsInfiniteQuery({ benefit, kind }));

  const items = data?.pages.flatMap((p) => p.items) ?? [];
  const total = data?.pages[0]?.total ?? 0;

  const loadMore = () => {
    // le bouton et la sentinelle peuvent se déclencher ensemble : une seule requête
    if (hasNextPage && !isFetchingNextPage) void fetchNextPage();
  };

  // Défilement infini : la sentinelle sous la liste déclenche le chargement 200 px avant
  // d'être visible. Désactivée après une erreur, sinon elle relancerait la requête en boucle.
  const sentinelRef = useIntersection(loadMore, {
    rootMargin: '200px',
    enabled: hasNextPage && !isFetchingNextPage && !isFetchNextPageError && !isPlaceholderData,
  });

  const updateParam = (key: string, value: string) => {
    const next = new URLSearchParams(params);
    if (value) next.set(key, value);
    else next.delete(key);
    setParams(next);
  };

  // Nouvelle entrée d'historique (comme un changement de filtre) : « précédent » ramène les filtres.
  const resetFilters = () => setParams(new URLSearchParams());

  // Le bouton de l'état vide va disparaître avec la liste vide : on donne le focus à « Réinitialiser »
  // (même action, toujours présent) avant, sinon le focus clavier repartirait sur <body>.
  const clearFromEmptyState = () => {
    resetFilters();
    resetRef.current?.focus();
  };

  return (
    <div className={styles.page}>
      <h1>Mes opérations</h1>

      <div className={styles.filters} role="group" aria-label="Filtres">
        <Select
          label="Avantage"
          className={styles.filter}
          value={benefit ?? ''}
          options={benefitOptions}
          onValueChange={(b) => updateParam('benefit', b)}
        />
        <Select
          label="Type"
          className={styles.filter}
          value={kind ?? ''}
          options={kindOptions}
          onValueChange={(k) => updateParam('kind', k)}
        />
        <Button ref={resetRef} variant="ghost" onClick={resetFilters}>
          Réinitialiser
        </Button>
      </div>

      {isPending && <Loader />}
      {/* erreur du premier chargement ; celle d'une page suivante est affichée sous la liste */}
      {isError && !isFetchNextPageError && (
        <ErrorState message="Impossible de charger les opérations." onRetry={() => refetch()} />
      )}
      {data &&
        items.length === 0 &&
        (hasFilters ? (
          <EmptyState title="Aucune opération ne correspond à ces filtres">
            <Button variant="secondary" onClick={clearFromEmptyState}>
              Effacer les filtres
            </Button>
          </EmptyState>
        ) : (
          <EmptyState title="Aucune opération pour l’instant" />
        ))}
      {items.length > 0 && (
        <>
          <p className={styles.count} aria-live="polite">
            {`${total} opération${total > 1 ? 's' : ''}${hasNextPage ? ` · ${items.length} affichées` : ''}`}
          </p>
          <ul
            className={listStyles.list}
            aria-label="Opérations"
            style={{ opacity: isPlaceholderData ? 0.6 : 1 }}
          >
            {items.map((t) => (
              <TransactionRow key={t.id} transaction={t} />
            ))}
          </ul>
          <div ref={sentinelRef} aria-hidden="true" />

          {hasNextPage ? (
            <div className={styles.more}>
              {isFetchNextPageError && <ErrorState message="Impossible de charger la suite des opérations." />}
              {isFetchingNextPage && <Loader label="Chargement des opérations suivantes…" />}
              {/* Repli pour le clavier et les lecteurs d'écran. Le bouton reste monté pendant le
                  chargement et après une erreur (il sert alors à réessayer) : s'il disparaissait,
                  le focus clavier repartirait en haut de la page. */}
              <Button variant="secondary" onClick={loadMore}>
                {isFetchNextPageError ? 'Réessayer' : 'Charger plus d’opérations'}
              </Button>
            </div>
          ) : (
            <p className={styles.end}>Toutes les opérations sont affichées</p>
          )}
        </>
      )}
    </div>
  );
}
