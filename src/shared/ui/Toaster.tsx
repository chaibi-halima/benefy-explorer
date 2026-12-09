import { Button } from './Button';
import { useToastStore } from './toastStore';
import styles from './Toaster.module.scss';

/**
 * Zone des notifications globales. Elle est toujours présente dans le DOM, même vide : un lecteur
 * d'écran n'annonce le contenu d'une zone `aria-live` que s'il la connaissait avant le changement.
 * `assertive` : ce sont des erreurs, annoncées sans attendre la fin de la lecture en cours.
 * Le focus n'est pas déplacé : l'utilisateur continue ce qu'il faisait.
 */
export function Toaster() {
  const toasts = useToastStore((s) => s.toasts);
  const dismiss = useToastStore((s) => s.dismiss);

  return (
    <section aria-label="Notifications" aria-live="assertive" className={styles.toaster}>
      {toasts.map((toast) => (
        <div key={toast.id} className={styles.toast}>
          <p className={styles.message}>{toast.message}</p>
          <Button variant="ghost" className={styles.close} aria-label="Fermer la notification" onClick={() => dismiss(toast.id)}>
            <span aria-hidden="true">×</span>
          </Button>
        </div>
      ))}
    </section>
  );
}
