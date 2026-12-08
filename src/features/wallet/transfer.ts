import { z } from 'zod';
import { benefitTypeSchema, type TransferRequest, type Wallet } from '@/api/types';
import { formatEuro } from '@/shared/lib/format';

const AMOUNT_PATTERN = /^\d+([.,]\d{1,2})?$/;

/** « 12,50 » → 12.5 ; undefined si la saisie n'est pas un montant positif à 2 décimales au plus. */
export function parseAmount(raw: string): number | undefined {
  const value = raw.trim();
  if (!AMOUNT_PATTERN.test(value)) return undefined;
  const amount = Number(value.replace(',', '.'));
  return amount > 0 ? amount : undefined;
}

/**
 * Règles du formulaire de transfert. Une fonction et pas un schéma figé : la règle « solde suffisant »
 * dépend des soldes reçus. Validation côté client = retour immédiat pour l'utilisateur ; le serveur
 * revalide tout (le solde a pu changer depuis un autre onglet) : c'est lui qui fait foi.
 *
 * Entrée (`TransferInput`) : la saisie, montant en texte (« 12,50 »).
 * Sortie (`TransferValues`) : prête à envoyer, montant en nombre.
 */
export function createTransferSchema(wallets: Wallet[]) {
  return z
    .object({ from: benefitTypeSchema, to: benefitTypeSchema, amount: z.string() })
    .transform((form, ctx) => {
      // Toutes les règles au même endroit : les erreurs des deux champs sont signalées ensemble.
      if (form.from === form.to) {
        ctx.addIssue({ code: 'custom', path: ['to'], message: 'Choisissez un solde différent de la source.' });
      }
      const amount = parseAmount(form.amount);
      const source = wallets.find((w) => w.benefit === form.from);
      if (amount === undefined) {
        ctx.addIssue({ code: 'custom', path: ['amount'], message: 'Saisissez un montant positif, par exemple 12,50.' });
        return z.NEVER;
      }
      if (source && toCents(amount) > toCents(source.balance)) {
        ctx.addIssue({
          code: 'custom',
          path: ['amount'],
          message: `Montant supérieur au solde disponible (${formatEuro(source.balance)}).`,
        });
      }
      return { ...form, amount };
    });
}

export type TransferInput = z.input<ReturnType<typeof createTransferSchema>>;
export type TransferValues = z.output<ReturnType<typeof createTransferSchema>>;

/** Soldes après le transfert : sert à la mise à jour optimiste du cache. Calcul en centimes. */
export function applyTransfer(wallets: Wallet[], { from, to, amount }: TransferRequest): Wallet[] {
  const cents = toCents(amount);
  return wallets.map((w) => {
    if (w.benefit === from) return { ...w, balance: (toCents(w.balance) - cents) / 100 };
    if (w.benefit === to) return { ...w, balance: (toCents(w.balance) + cents) / 100 };
    return w;
  });
}

const toCents = (euros: number) => Math.round(euros * 100);
