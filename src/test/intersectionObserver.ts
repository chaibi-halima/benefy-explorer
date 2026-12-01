/**
 * jsdom ne calcule pas la mise en page, donc ne fournit pas IntersectionObserver.
 * Ce faux enregistre les éléments observés ; un test déclenche l'intersection à la main
 * avec `triggerIntersection()`, enveloppé dans `act()` puisqu'il met à jour l'état React.
 */
const observers = new Set<FakeIntersectionObserver>();

class FakeIntersectionObserver implements IntersectionObserver {
  readonly root = null;
  readonly rootMargin: string;
  readonly scrollMargin: string;
  readonly thresholds: readonly number[] = [0];
  private readonly elements = new Set<Element>();

  constructor(
    private readonly callback: IntersectionObserverCallback,
    options?: IntersectionObserverInit,
  ) {
    this.rootMargin = options?.rootMargin ?? '0px';
    this.scrollMargin = options?.scrollMargin ?? '0px';
    observers.add(this);
  }

  observe(element: Element) {
    this.elements.add(element);
  }
  unobserve(element: Element) {
    this.elements.delete(element);
  }
  disconnect() {
    this.elements.clear();
    observers.delete(this);
  }
  takeRecords(): IntersectionObserverEntry[] {
    return [];
  }

  trigger(isIntersecting: boolean) {
    if (this.elements.size === 0) return;
    const entries = [...this.elements].map(
      (target) =>
        // seuls ces champs nous intéressent : le reste dépend d'une mise en page que jsdom n'a pas
        ({ target, isIntersecting, intersectionRatio: isIntersecting ? 1 : 0 }) as IntersectionObserverEntry,
    );
    this.callback(entries, this);
  }
}

export function installIntersectionObserver() {
  window.IntersectionObserver = FakeIntersectionObserver;
}

export function resetIntersectionObservers() {
  observers.clear();
}

/** Simule l'entrée (ou la sortie) de tous les éléments observés dans la zone visible. */
export function triggerIntersection(isIntersecting = true) {
  observers.forEach((observer) => observer.trigger(isIntersecting));
}
