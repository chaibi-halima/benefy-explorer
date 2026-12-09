import { useEffect, useId, useRef } from 'react';
import { Link, useParams } from 'react-router-dom';
import { isApiErrorPayload } from '@/api/rtkBaseQuery';
import { formatDistance } from '@/shared/lib/format';
import { BenefitBadge } from '@/shared/ui/BenefitBadge';
import { ErrorState, Loader } from '@/shared/ui/States';
import { categoryEmoji, categoryLabels } from './categories';
import { FavoriteButton } from './FavoriteButton';
import { useGetMerchantQuery } from './merchantsApi';
import styles from './MerchantDetailPage.module.scss';

export function MerchantDetailPage() {
  const { id = '' } = useParams();
  // RTK Query : `isLoading` = premier chargement sans donnée (le `isPending` de React Query)
  const { data: merchant, error, isLoading, refetch } = useGetMerchantQuery(id);
  const benefitsTitleId = useId();
  // L'erreur est un objet sérialisable (pas une instance d'ApiError) : l'état Redux doit le rester
  const notFound = isApiErrorPayload(error) && error.status === 404;

  // Changement de page dans une SPA : le lecteur d'écran n'annonce rien et le focus reste
  // sur le lien cliqué, qui n'existe plus. On place le focus sur le <h1> dès qu'il apparaît
  // (commerçant chargé, ou écran 404). La clé ne change qu'à ce moment-là : un refetch
  // en arrière-plan ne vole pas le focus.
  const titleRef = useRef<HTMLHeadingElement>(null);
  const titleKey = merchant?.id ?? (notFound ? 'introuvable' : null);
  useEffect(() => {
    if (titleKey) titleRef.current?.focus();
  }, [titleKey]);

  return (
    <div className={styles.page}>
      <Link to="/explorer" className={styles.back}>
        <span aria-hidden="true">←</span>Retour à Explorer
      </Link>

      {isLoading && <Loader label="Chargement du commerçant…" />}

      {notFound && (
        <section className={styles.notFound}>
          <h1 ref={titleRef} tabIndex={-1}>
            Commerçant introuvable
          </h1>
          <p>Ce commerçant n’existe pas ou n’est plus partenaire.</p>
        </section>
      )}

      {error && !notFound && (
        <ErrorState message="Impossible de charger ce commerçant." onRetry={() => refetch()} />
      )}

      {merchant && (
        <article className={styles.card}>
          <header className={styles.header}>
            <div className={styles.icon} aria-hidden="true">
              {categoryEmoji[merchant.category]}
            </div>
            <div className={styles.titles}>
              <h1 ref={titleRef} tabIndex={-1}>
                {merchant.name}
              </h1>
              <p className={styles.category}>{categoryLabels[merchant.category]}</p>
            </div>
            <FavoriteButton merchantId={merchant.id} merchantName={merchant.name} />
          </header>

          {merchant.discount && (
            <p className={styles.discount}>−{merchant.discount} % sur vos achats chez ce commerçant</p>
          )}

          <dl className={styles.details}>
            <div>
              <dt>Adresse</dt>
              <dd>
                {merchant.address}, {merchant.city}
              </dd>
            </div>
            <div>
              <dt>Distance</dt>
              <dd>{formatDistance(merchant.distance)}</dd>
            </div>
            <div>
              <dt>Note</dt>
              <dd>
                <span aria-hidden="true">★ </span>
                {merchant.rating.toLocaleString('fr-FR')} sur 5
              </dd>
            </div>
          </dl>

          <h2 id={benefitsTitleId} className={styles.subtitle}>
            Avantages acceptés
          </h2>
          <ul className={styles.benefits} aria-labelledby={benefitsTitleId}>
            {merchant.acceptedBenefits.map((b) => (
              <li key={b}>
                <BenefitBadge benefit={b} />
              </li>
            ))}
          </ul>
        </article>
      )}
    </div>
  );
}
