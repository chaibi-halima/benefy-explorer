import { useCallback, useEffect, useRef } from 'react';

interface UseIntersectionOptions {
  /** Marge autour de la zone visible : '200px' déclenche avant que l'élément n'apparaisse. */
  rootMargin?: string;
  /** false : on n'observe pas (rien à charger, chargement en cours, erreur…). */
  enabled?: boolean;
}

/**
 * Appelle `onIntersect` quand l'élément entre dans la zone visible.
 * Renvoie une callback ref à poser sur l'élément observé (la « sentinelle »).
 *
 * Repasser `enabled` à true crée un nouvel observateur, et le navigateur notifie
 * immédiatement l'état courant : si la sentinelle est encore visible après un chargement
 * (grand écran), la page suivante est demandée sans attendre un nouveau défilement.
 */
export function useIntersection(onIntersect: () => void, { rootMargin = '0px', enabled = true }: UseIntersectionOptions = {}) {
  // la dernière version de la callback, sans recréer l'observateur à chaque rendu
  const onIntersectRef = useRef(onIntersect);
  useEffect(() => {
    onIntersectRef.current = onIntersect;
  });

  return useCallback(
    (element: Element | null) => {
      if (!element || !enabled) return;
      const observer = new IntersectionObserver(
        (entries) => {
          if (entries.some((entry) => entry.isIntersecting)) onIntersectRef.current();
        },
        { rootMargin },
      );
      observer.observe(element);
      // React 19 : une callback ref peut renvoyer une fonction de nettoyage
      return () => observer.disconnect();
    },
    [enabled, rootMargin],
  );
}
