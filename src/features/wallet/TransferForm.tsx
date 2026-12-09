import { zodResolver } from '@hookform/resolvers/zod';
import { useId, useMemo, useState } from 'react';
import { useController, useForm } from 'react-hook-form';
import { isBusinessError } from '@/api/client';
import type { Wallet } from '@/api/types';
import { formatEuro } from '@/shared/lib/format';
import { Button } from '@/shared/ui/Button';
import { Select } from '@/shared/ui/Select';
import { TextField } from '@/shared/ui/TextField';
import { useTransfer } from './api';
import { createTransferSchema, type TransferInput, type TransferValues } from './transfer';
import styles from './TransferForm.module.scss';

export function TransferForm({ wallets }: { wallets: Wallet[] }) {
  const [success, setSuccess] = useState('');
  const transfer = useTransfer();
  const id = useId();
  const walletOptions = wallets.map((w) => ({ value: w.benefit, label: w.label }));
  const schema = useMemo(() => createTransferSchema(wallets), [wallets]);

  // Entrée (montant en texte) ≠ sortie (montant en nombre) : les 3 génériques sont nécessaires.
  const {
    control,
    register,
    handleSubmit,
    setError,
    resetField,
    formState: { errors },
  } = useForm<TransferInput, unknown, TransferValues>({
    resolver: zodResolver(schema),
    // valide un champ quand on le quitte, puis à chaque frappe : pas d'erreur pendant la première saisie
    mode: 'onTouched',
    defaultValues: { from: wallets[0]?.benefit ?? 'meal', to: wallets[1]?.benefit ?? 'gift', amount: '' },
  });

  // Select est contrôlé (value + onValueChange typé) : useController fait le lien avec le formulaire.
  // Appelés ici, avant `register('amount')` : RHF place le focus sur le premier champ en erreur dans
  // l'ordre d'enregistrement, qui doit suivre l'ordre de l'écran (un <Controller> s'enregistrerait après).
  const { field: fromField } = useController({
    control,
    name: 'from',
    // changer de source change le solde disponible : « Vers » et « Montant » sont revalidés
    rules: { deps: ['to', 'amount'] },
  });
  const { field: toField } = useController({ control, name: 'to' });

  // handleSubmit ne l'appelle que si le schéma est respecté ; sinon il place le focus sur le 1er champ en erreur.
  const onValid = (values: TransferValues) => {
    // pas de double envoi ; on ne désactive pas le bouton, qui perdrait alors le focus clavier
    if (transfer.isPending) return;
    setSuccess('');
    transfer.mutate(values, {
      onSuccess: () => {
        setSuccess(`Transfert de ${formatEuro(values.amount)} effectué.`);
        resetField('amount');
      },
      // Le refus du serveur (solde insuffisant…) concerne le montant : il devient une erreur de ce champ,
      // effacée comme les autres dès que la saisie est corrigée. Réseau, 5xx et 401 sont traités
      // globalement (toast ou déconnexion, cf. app/queryClient.ts) : ils ne concernent pas ce champ.
      onError: (error) => {
        if (isBusinessError(error)) setError('amount', { type: 'server', message: error.message }, { shouldFocus: true });
      },
    });
  };

  return (
    <form
      className={styles.form}
      onSubmit={(e) => void handleSubmit(onValid)(e)}
      noValidate
      aria-labelledby={`${id}-title`}
    >
      <h2 id={`${id}-title`}>Transférer entre mes soldes</h2>

      <div className={styles.fields}>
        <Select
          label="Depuis"
          name={fromField.name}
          value={fromField.value}
          options={walletOptions}
          onValueChange={fromField.onChange}
          onBlur={fromField.onBlur}
          ref={fromField.ref}
        />
        <Select
          label="Vers"
          name={toField.name}
          value={toField.value}
          options={walletOptions}
          error={errors.to?.message}
          onValueChange={toField.onChange}
          onBlur={toField.onBlur}
          ref={toField.ref}
        />
        {/* texte + inputMode : accepte la virgule française, clavier numérique sur mobile */}
        <TextField
          label="Montant"
          type="text"
          inputMode="decimal"
          autoComplete="off"
          suffix="€"
          error={errors.amount?.message}
          {...register('amount')}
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
