import { useQuery } from '@tanstack/react-query';
import { useEffect, useMemo, useRef } from 'react';
import type { BenefitType, MerchantCategory } from '@/api/types';
import { useAppDispatch, useAppSelector } from '@/app/store';
import { useDebouncedValue } from '@/shared/lib/useDebouncedValue';
import { benefitLabels } from '@/shared/ui/BenefitBadge';
import { Button } from '@/shared/ui/Button';
import { Chip } from '@/shared/ui/Chip';
import { Select, type SelectOption } from '@/shared/ui/Select';
import { EmptyState, ErrorState, Loader } from '@/shared/ui/States';
import { TextField } from '@/shared/ui/TextField';
import { type MerchantSearch, merchantsQuery } from './api';
import { categoryLabels } from './categories';
import {
  clearFilters,
  reset,
  setBenefit,
  setCategory,
  setFavoritesOnly,
  setQuery,
  setSort,
} from './explorerSlice';
import { useFavoritesStore } from './favoritesStore';
import { MerchantCard } from './MerchantCard';
import styles from './ExplorerPage.module.scss';

const benefitOptions: SelectOption<BenefitType | ''>[] = [
  { value: '', label: 'Tous' },
  ...(Object.keys(benefitLabels) as BenefitType[]).map((b) => ({ value: b, label: benefitLabels[b] })),
];
const sortOptions: SelectOption<MerchantSearch['sort']>[] = [
  { value: 'distance', label: 'Distance' },
  { value: 'rating', label: 'Note' },
];

export function ExplorerPage() {
  // Un sélecteur par champ : useSelector compare le résultat avec `===`. Un sélecteur qui renverrait
  // un nouvel objet (`(s) => ({ ...s.explorer })`) ferait re-rendre la page à chaque action dispatchée.
  const q = useAppSelector((s) => s.explorer.q);
  const category = useAppSelector((s) => s.explorer.category);
  const benefit = useAppSelector((s) => s.explorer.benefit);
  const sort = useAppSelector((s) => s.explorer.sort);
  const favoritesOnly = useAppSelector((s) => s.explorer.favoritesOnly);
  const dispatch = useAppDispatch();
  const favoriteIds = useFavoritesStore((s) => s.ids);
  const debouncedQ = useDebouncedValue(q, 300);

  const { data, isPending, isError, isFetching, refetch } = useQuery(
    merchantsQuery({ q: debouncedQ, category, benefit, sort }),
  );

  // Les favoris ne vivent que dans le navigateur : on filtre la réponse côté client.
  // useMemo : la référence ne change que si les données ou les favoris changent, ce qui
  // rend explicite le déclenchement de l'effet de focus ci-dessous.
  const merchants = useMemo(
    () => (favoritesOnly ? data?.filter((m) => favoriteIds.includes(m.id)) : data),
    [data, favoritesOnly, favoriteIds],
  );

  // En mode « Favoris uniquement », retirer un favori fait disparaître la carte… et le bouton
  // qui avait le focus. On le replace sur le cœur de la carte voisine, sinon sur la bascule.
  // Les cœurs sont indexés par id (callback refs) : on ne dépend pas de la structure du DOM.
  const favoriteButtons = useRef(new Map<string, HTMLButtonElement>());
  const favoritesToggleRef = useRef<HTMLButtonElement>(null);
  const pendingFocus = useRef<{ nextId: string | undefined } | null>(null);

  useEffect(() => {
    if (!pendingFocus.current) return;
    const { nextId } = pendingFocus.current;
    pendingFocus.current = null;
    const next = nextId ? favoriteButtons.current.get(nextId) : undefined;
    (next ?? favoritesToggleRef.current)?.focus();
  }, [merchants]);

  // Les boutons de l'état vide disparaissent avec la liste vide : on donne le focus à un contrôle
  // toujours affiché AVANT (dans le clic, pas dans un effet), sinon il repartirait sur <body>.
  // « Effacer les autres filtres » garde les favoris : focus sur leur bascule, pas sur « Réinitialiser »,
  // qui les effacerait au second appui.
  const resetRef = useRef<HTMLButtonElement>(null);
  const clearAllFromEmptyState = () => {
    dispatch(reset());
    resetRef.current?.focus();
  };
  const clearOtherFiltersFromEmptyState = () => {
    dispatch(clearFilters());
    favoritesToggleRef.current?.focus();
  };

  // Liste vide : trois situations, trois messages
  const hasOtherFilters = Boolean(debouncedQ.trim() || category || benefit);
  const emptyState = !favoritesOnly ? (
    <EmptyState title="Aucun commerçant trouvé">
      <Button variant="secondary" onClick={clearAllFromEmptyState}>
        Effacer les filtres
      </Button>
    </EmptyState>
  ) : hasOtherFilters ? (
    <EmptyState title="Aucun favori ne correspond à ces filtres">
      <Button variant="secondary" onClick={clearOtherFiltersFromEmptyState}>
        Effacer les autres filtres
      </Button>
    </EmptyState>
  ) : (
    // aucun favori, ou des favoris qui n'existent plus dans le catalogue
    <EmptyState title="Aucun favori pour l’instant">
      <p>Touchez le cœur d’un commerçant pour le retrouver ici.</p>
    </EmptyState>
  );

  return (
    <div className={styles.page}>
      <header>
        <h1>Explorer</h1>
        <p className={styles.subtitle}>Trouvez où utiliser vos avantages près de chez vous.</p>
      </header>

      <div role="search">
        <TextField
          label="Rechercher un commerçant ou une ville"
          hideLabel
          size="lg"
          type="search"
          placeholder="Rechercher un commerçant ou une ville…"
          value={q}
          onChange={(e) => dispatch(setQuery(e.target.value))}
        />
      </div>

      <div className={styles.chips} role="group" aria-label="Catégories">
        {(Object.keys(categoryLabels) as MerchantCategory[]).map((c) => (
          <Chip key={c} pressed={category === c} onClick={() => dispatch(setCategory(category === c ? undefined : c))}>
            {categoryLabels[c]}
          </Chip>
        ))}
      </div>

      <div className={styles.toolbar}>
        <Select
          label="Avantage accepté"
          value={benefit ?? ''}
          options={benefitOptions}
          onValueChange={(b) => dispatch(setBenefit(b || undefined))}
        />
        <Select label="Trier par" value={sort} options={sortOptions} onValueChange={(value) => dispatch(setSort(value))} />
        <Chip ref={favoritesToggleRef} pressed={favoritesOnly} onClick={() => dispatch(setFavoritesOnly(!favoritesOnly))}>
          Favoris uniquement
        </Chip>
        <Button ref={resetRef} variant="ghost" onClick={() => dispatch(reset())}>
          Réinitialiser
        </Button>
      </div>

      {isPending && <Loader label="Recherche des commerçants…" />}
      {isError && <ErrorState message="La recherche a échoué." onRetry={() => refetch()} />}
      {merchants && (
        <>
          <p className={styles.count} aria-live="polite" aria-busy={isFetching}>
            {merchants.length} résultat{merchants.length > 1 ? 's' : ''}
          </p>
          {merchants.length === 0 ? (
            emptyState
          ) : (
            <ul className={styles.list} aria-label="Commerçants">
              {merchants.map((m, index) => (
                <li key={m.id}>
                  <MerchantCard
                    merchant={m}
                    favoriteButtonRef={(el) => {
                      if (el) favoriteButtons.current.set(m.id, el);
                      else favoriteButtons.current.delete(m.id);
                    }}
                    onUnfavorite={
                      favoritesOnly
                        ? () => {
                            // la carte retirée laisse sa place à la suivante, ou à la précédente si c'était la dernière
                            pendingFocus.current = {
                              nextId: (merchants[index + 1] ?? merchants[index - 1])?.id,
                            };
                          }
                        : undefined
                    }
                  />
                </li>
              ))}
            </ul>
          )}
        </>
      )}
    </div>
  );
}
