import clsx from 'clsx';
import { type InputHTMLAttributes, type Ref, useId } from 'react';
import fieldStyles from './Field.module.scss';
import styles from './TextField.module.scss';

export interface TextFieldProps extends Omit<InputHTMLAttributes<HTMLInputElement>, 'size'> {
  /** Libellé, toujours présent pour le nom accessible, même masqué avec `hideLabel`. */
  label: string;
  /** Aide affichée sous le champ et lue avec lui. */
  hint?: string;
  /** Message d'erreur : rend le champ invalide (`aria-invalid`), lié et annoncé. */
  error?: string;
  /** Masque le label à l'écran sans le retirer pour les lecteurs d'écran. */
  hideLabel?: boolean;
  /** `lg` : grand champ mis en avant (recherche). */
  size?: 'md' | 'lg';
  /** Unité affichée dans le champ (« € »), décorative. */
  suffix?: string;
  /** Classe du conteneur, pour la mise en page (largeur, marges). */
  className?: string;
  /** React 19 : `ref` est une prop ordinaire, transmise à l'`<input>`. */
  ref?: Ref<HTMLInputElement>;
}

export function TextField({
  label,
  hint,
  error,
  hideLabel,
  size = 'md',
  suffix,
  className,
  id,
  'aria-describedby': describedBy,
  ref,
  ...inputProps
}: TextFieldProps) {
  const generatedId = useId();
  const inputId = id ?? generatedId;
  const errorId = `${inputId}-error`;
  const hintId = `${inputId}-hint`;
  // l'erreur d'abord : c'est l'information la plus urgente à entendre
  const describedByIds = [error && errorId, hint && hintId, describedBy].filter(Boolean).join(' ') || undefined;

  return (
    <div className={clsx(fieldStyles.field, className)}>
      <label htmlFor={inputId} className={clsx(fieldStyles.label, hideLabel && 'visually-hidden')}>
        {label}
      </label>
      <div className={styles.wrapper}>
        <input
          ref={ref}
          id={inputId}
          className={clsx(fieldStyles.control, styles[size], suffix && styles.withSuffix)}
          aria-invalid={error ? true : undefined}
          aria-describedby={describedByIds}
          {...inputProps}
        />
        {suffix && (
          <span className={styles.suffix} aria-hidden="true">
            {suffix}
          </span>
        )}
      </div>
      {error && (
        <p id={errorId} className={fieldStyles.error} role="alert">
          {error}
        </p>
      )}
      {hint && (
        <p id={hintId} className={fieldStyles.hint}>
          {hint}
        </p>
      )}
    </div>
  );
}
