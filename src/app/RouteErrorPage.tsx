import { useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import { Button } from '@/shared/ui/Button';
import styles from './RouteErrorPage.module.scss';

/**
 * Rendu par React Router (`errorElement`) quand une route plante pendant son rendu.
 * Le message reste générique : le détail technique n'aide pas l'utilisateur et peut révéler
 * des informations internes. Il est journalisé par React Router en développement ; en production,
 * on l'enverrait à un outil de suivi d'erreurs (Sentry…) avec `useRouteError()`.
 *
 * @param standalone hors du Layout (boundary racine) : la page fournit elle-même son `<main>`.
 */
export function RouteErrorPage({ standalone = false }: { standalone?: boolean }) {
  const titleRef = useRef<HTMLHeadingElement>(null);

  // le contenu a changé sans navigation : on place le focus sur le titre pour qu'il soit annoncé
  useEffect(() => titleRef.current?.focus(), []);

  const content = (
    <div className={styles.page}>
      <h1 ref={titleRef} tabIndex={-1} className={styles.title}>
        Une erreur inattendue est survenue
      </h1>
      <p className={styles.text}>
        Cette page n’a pas pu s’afficher. Vous pouvez revenir à l’accueil ou recharger la page.
      </p>
      <div className={styles.actions}>
        <Link to="/" className={styles.home}>
          Retour à l’accueil
        </Link>
        <Button variant="secondary" onClick={() => window.location.reload()}>
          Recharger la page
        </Button>
      </div>
    </div>
  );

  return standalone ? <main className={styles.standalone}>{content}</main> : content;
}
