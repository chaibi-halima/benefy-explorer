import type { Ref } from 'react';
import { useFavoritesStore } from './favoritesStore';
import styles from './FavoriteButton.module.scss';

interface FavoriteButtonProps {
  merchantId: string;
  merchantName: string;
  /** Appelé juste avant le retrait des favoris (permet au parent de gérer le focus). */
  onUnfavorite?: () => void;
  ref?: Ref<HTMLButtonElement>;
}

/**
 * Bouton cœur. Nom fixe + aria-pressed : c'est l'état « enfoncé » qui dit si le commerçant
 * est en favori, pas le libellé.
 * React 19 : `ref` est une prop ordinaire, plus besoin de forwardRef.
 */
export function FavoriteButton({ merchantId, merchantName, onUnfavorite, ref }: FavoriteButtonProps) {
  // sélecteur qui renvoie un booléen : seul ce bouton se re-rend au toggle
  const isFavorite = useFavoritesStore((s) => s.isFavorite(merchantId));
  const toggleFavorite = useFavoritesStore((s) => s.toggle);

  return (
    <button
      ref={ref}
      type="button"
      className={styles.favorite}
      aria-pressed={isFavorite}
      aria-label={`Ajouter ${merchantName} aux favoris`}
      onClick={() => {
        if (isFavorite) onUnfavorite?.();
        toggleFavorite(merchantId);
      }}
    >
      <span aria-hidden="true">{isFavorite ? '♥' : '♡'}</span>
    </button>
  );
}
