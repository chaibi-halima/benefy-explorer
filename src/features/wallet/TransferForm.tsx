import { type FormEvent, useId, useState } from 'react';
import { ApiError } from '@/api/client';
import type { BenefitType, Wallet } from '@/api/types';
import { formatEuro } from '@/shared/lib/format';
import { Button } from '@/shared/ui/Button';
import { Select } from '@/shared/ui/Select';
import { TextField } from '@/shared/ui/TextField';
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
  const walletOptions = wallets.map((w) => ({ value: w.benefit, label: w.label }));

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
        <Select
          label="Depuis"
          value={from}
          options={walletOptions}
          onValueChange={(value) => {
            setFrom(value);
            clearError('to');
            clearError('amount');
          }}
        />
        <Select
          label="Vers"
          value={to}
          options={walletOptions}
          error={errors.to}
          onValueChange={(value) => {
            setTo(value);
            clearError('to');
          }}
        />
        {/* texte + inputMode : accepte la virgule française, clavier numérique sur mobile */}
        <TextField
          label="Montant"
          type="text"
          inputMode="decimal"
          autoComplete="off"
          suffix="€"
          value={amount}
          error={amountError}
          onChange={(e) => {
            setAmount(e.target.value);
            clearError('amount');
          }}
        />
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
