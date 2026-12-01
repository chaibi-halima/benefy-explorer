import { type FormEvent, useId, useState } from 'react';
import { ApiError } from '@/api/client';
import type { BenefitType, Wallet } from '@/api/types';
import { formatEuro } from '@/shared/lib/format';
import { Button } from '@/shared/ui/Button';
import { useTransfer } from './api';
import { parseAmount, type TransferErrors, validateTransfer } from './transfer';
import styles from './TransferForm.module.scss';

export function TransferForm({ wallets }: { wallets: Wallet[] }) {
  const [from, setFrom] = useState<BenefitType>(wallets[0]?.benefit ?? 'meal');
  const [to, setTo] = useState<BenefitType>(wallets[1]?.benefit ?? 'gift');
  const [amount, setAmount] = useState('');
  const [errors, setErrors] = useState<TransferErrors>({});
  const [success, setSuccess] = useState('');
  const transfer = useTransfer();
  const id = useId();

  // Le refus du serveur (solde insuffisant…) concerne le montant : on l'affiche sous ce champ.
  const serverError = transfer.isError
    ? transfer.error instanceof ApiError
      ? transfer.error.message
      : 'Le transfert a échoué. Réessayez.'
    : undefined;
  const amountError = errors.amount ?? serverError;

  const onSubmit = (e: FormEvent) => {
    e.preventDefault();
    // pas de double envoi ; on ne désactive pas le bouton, qui perdrait alors le focus clavier
    if (transfer.isPending) return;
    setSuccess('');
    const nextErrors = validateTransfer({ from, to, amount }, wallets);
    setErrors(nextErrors);
    const value = parseAmount(amount);
    if (Object.keys(nextErrors).length > 0 || value === undefined) return;

    transfer.mutate(
      { from, to, amount: value },
      {
        onSuccess: () => {
          setSuccess(`Transfert de ${formatEuro(value)} effectué.`);
          setAmount('');
        },
      },
    );
  };

  // Corriger un champ efface son erreur (et le refus du serveur, qui portait sur la saisie précédente).
  const clearError = (field: keyof TransferErrors) => {
    setErrors((current) => {
      const next = { ...current };
      delete next[field];
      return next;
    });
    if (transfer.isError) transfer.reset();
  };

  return (
    <form className={styles.form} onSubmit={onSubmit} noValidate aria-labelledby={`${id}-title`}>
      <h2 id={`${id}-title`}>Transférer entre mes soldes</h2>

      <div className={styles.fields}>
        <div className={styles.field}>
          <label htmlFor={`${id}-from`}>Depuis</label>
          <select
            id={`${id}-from`}
            value={from}
            onChange={(e) => {
              setFrom(e.target.value as BenefitType);
              clearError('to');
              clearError('amount');
            }}
          >
            {wallets.map((w) => (
              <option key={w.benefit} value={w.benefit}>
                {w.label}
              </option>
            ))}
          </select>
        </div>

        <div className={styles.field}>
          <label htmlFor={`${id}-to`}>Vers</label>
          <select
            id={`${id}-to`}
            value={to}
            aria-invalid={errors.to ? true : undefined}
            aria-describedby={errors.to ? `${id}-to-error` : undefined}
            onChange={(e) => {
              setTo(e.target.value as BenefitType);
              clearError('to');
            }}
          >
            {wallets.map((w) => (
              <option key={w.benefit} value={w.benefit}>
                {w.label}
              </option>
            ))}
          </select>
          {errors.to && (
            <p id={`${id}-to-error`} className={styles.error} role="alert">
              {errors.to}
            </p>
          )}
        </div>

        <div className={styles.field}>
          <label htmlFor={`${id}-amount`}>Montant</label>
          <div className={styles.amount}>
            {/* texte + inputMode : accepte la virgule française, clavier numérique sur mobile */}
            <input
              id={`${id}-amount`}
              type="text"
              inputMode="decimal"
              autoComplete="off"
              value={amount}
              aria-invalid={amountError ? true : undefined}
              aria-describedby={amountError ? `${id}-amount-error` : undefined}
              onChange={(e) => {
                setAmount(e.target.value);
                clearError('amount');
              }}
            />
            <span aria-hidden="true">€</span>
          </div>
          {amountError && (
            <p id={`${id}-amount-error`} className={styles.error} role="alert">
              {amountError}
            </p>
          )}
        </div>
      </div>

      <div className={styles.actions}>
        <Button type="submit" aria-busy={transfer.isPending || undefined}>
          Transférer
        </Button>
        {/* région toujours présente dans le DOM : son changement de texte est annoncé */}
        <p className={styles.success} role="status">
          {success}
        </p>
      </div>
    </form>
  );
}
