import { create } from 'zustand';

export interface Toast {
  id: number;
  message: string;
}

interface ToastState {
  toasts: Toast[];
  /** Affiche un message jusqu'à ce que l'utilisateur le ferme (pas de délai : WCAG 2.2.1). */
  show: (message: string) => void;
  dismiss: (id: number) => void;
}

let nextId = 0;

/**
 * Notifications globales. Un store plutôt qu'un contexte React : on peut afficher un toast depuis
 * du code hors composant, comme le `MutationCache` du QueryClient (`useToastStore.getState().show`).
 */
export const useToastStore = create<ToastState>()((set) => ({
  toasts: [],
  show: (message) =>
    set((state) =>
      // deux clics sur un bouton en échec : un seul message, pas une pile de doublons
      state.toasts.some((t) => t.message === message)
        ? state
        : { toasts: [...state.toasts, { id: (nextId += 1), message }] },
    ),
  dismiss: (id) => set((state) => ({ toasts: state.toasts.filter((t) => t.id !== id) })),
}));
