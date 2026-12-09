import { type Ref, useId } from 'react';
import { Link } from 'react-router-dom';
import type { Merchant } from '@/api/types';
import { formatDistance } from '@/shared/lib/format';
import { BenefitBadge } from '@/shared/ui/BenefitBadge';
import { categoryEmoji, categoryLabels } from './categories';
import { FavoriteButton } from './FavoriteButton';
import { MERCHANT_FRESH_SECONDS, usePrefetch } from './merchantsApi';
import styles from './MerchantCard.module.scss';

interface MerchantCardProps {
  merchant: Merchant;
  /** Appelé quand le commerçant est retiré des favoris (permet au parent de gérer le focus). */
  onUnfavorite?: () => void;
  /** Ref vers le bouton cœur, pour que le parent puisse y déplacer le focus. */
  favoriteButtonRef?: Ref<HTMLButtonElement>;
}

export function MerchantCard({ merchant: m, onUnfavorite, favoriteButtonRef }: MerchantCardProps) {
  const titleId = useId();
  // Survol ou focus clavier : on lance la requête du détail avant le clic (RTK Query, bonus ARCH-1).
  // `ifOlderThan` : une donnée de moins d'une minute n'est pas redemandée (le `staleTime` de React Query).
  const prefetchMerchant = usePrefetch('getMerchant', { ifOlderThan: MERCHANT_FRESH_SECONDS });
  const prefetch = () => prefetchMerchant(m.id);

  return (
    <article className={styles.card} aria-labelledby={titleId}>
      <div className={styles.icon} aria-hidden="true">
        {categoryEmoji[m.category]}
      </div>
      <div className={styles.body}>
        <h2 id={titleId} className={styles.name}>
          {/* « Stretched link » : son ::after couvre toute la carte, qui devient cliquable
              sans imbriquer le bouton cœur dans un lien (HTML invalide). */}
          <Link to={`/explorer/${m.id}`} className={styles.link} onMouseEnter={prefetch} onFocus={prefetch}>
            {m.name}
          </Link>
        </h2>
        <p className={styles.meta}>
          {categoryLabels[m.category]} · {m.city} · {formatDistance(m.distance)} ·{' '}
          <span aria-label={`Note ${m.rating} sur 5`}>★ {m.rating.toLocaleString('fr-FR')}</span>
        </p>
        <div className={styles.badges}>
          {m.acceptedBenefits.map((b) => (
            <BenefitBadge key={b} benefit={b} />
          ))}
          {m.discount && <span className={styles.discount}>−{m.discount} %</span>}
        </div>
      </div>
      {/* au-dessus du lien étendu, pour rester cliquable */}
      <div className={styles.actions}>
        <FavoriteButton
          ref={favoriteButtonRef}
          merchantId={m.id}
          merchantName={m.name}
          onUnfavorite={onUnfavorite}
        />
      </div>
    </article>
  );
}
