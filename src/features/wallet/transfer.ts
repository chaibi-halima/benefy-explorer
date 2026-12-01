import type { BenefitType, TransferRequest, Wallet } from '@/api/types';
import { formatEuro } from '@/shared/lib/format';

export interface TransferForm {
  from: BenefitType;
  to: BenefitType;
  /** Saisie brute : « 12,50 » ou « 12.5 » */
  amount: string;
}

export type TransferErrors = Partial<Record<keyof TransferForm, string>>;

const AMOUNT_PATTERN = /^\d+([.,]\d{1,2})?$/;

/** « 12,50 » → 12.5 ; undefined si la saisie n'est pas un montant positif à 2 décimales au plus. */
export function parseAmount(raw: string): number | undefined {
  const value = raw.trim();
  if (!AMOUNT_PATTERN.test(value)) return undefined;
  const amount = Number(value.replace(',', '.'));
  return amount > 0 ? amount : undefined;
}

/**
 * Validation côté client : retour immédiat pour l'utilisateur. Le serveur revalide tout
 * (le solde a pu changer depuis un autre onglet) : c'est lui qui fait foi.
 */
export function validateTransfer(form: TransferForm, wallets: Wallet[]): TransferErrors {
  const errors: TransferErrors = {};
  if (form.from === form.to) errors.to = 'Choisissez un solde différent de la source.';

  const amount = parseAmount(form.amount);
  const source = wallets.find((w) => w.benefit === form.from);
  if (amount === undefined) {
    errors.amount = 'Saisissez un montant positif, par exemple 12,50.';
  } else if (source && toCents(amount) > toCents(source.balance)) {
    errors.amount = `Montant supérieur au solde disponible (${formatEuro(source.balance)}).`;
  }
  return errors;
}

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
