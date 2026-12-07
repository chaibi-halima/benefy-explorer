import clsx from 'clsx';
import { type Ref, type SelectHTMLAttributes, useId } from 'react';
import fieldStyles from './Field.module.scss';

export interface SelectOption<T extends string> {
  value: T;
  label: string;
}

export interface SelectProps<T extends string>
  extends Omit<SelectHTMLAttributes<HTMLSelectElement>, 'value' | 'onChange' | 'children'> {
  label: string;
  value: T;
  options: readonly SelectOption<T>[];
  /** Reçoit la valeur typée de l'option choisie : plus de `e.target.value as …` chez l'appelant. */
  onValueChange: (value: T) => void;
  hint?: string;
  error?: string;
  /** Classe du conteneur, pour la mise en page (largeur, marges). */
  className?: string;
  ref?: Ref<HTMLSelectElement>;
}

/**
 * Liste déroulante native : le comportement au clavier, sur mobile et avec un lecteur d'écran
 * est celui du système, sans rien réimplémenter.
 */
export function Select<T extends string>({
  label,
  value,
  options,
  onValueChange,
  hint,
  error,
  className,
  id,
  'aria-describedby': describedBy,
  ref,
  ...selectProps
}: SelectProps<T>) {
  const generatedId = useId();
  const selectId = id ?? generatedId;
  const errorId = `${selectId}-error`;
  const hintId = `${selectId}-hint`;
  const describedByIds = [error && errorId, hint && hintId, describedBy].filter(Boolean).join(' ') || undefined;

  return (
    <div className={clsx(fieldStyles.field, className)}>
      <label htmlFor={selectId} className={fieldStyles.label}>
        {label}
      </label>
      <select
        ref={ref}
        id={selectId}
        className={fieldStyles.control}
        value={value}
        aria-invalid={error ? true : undefined}
        aria-describedby={describedByIds}
        onChange={(e) => {
          // la valeur vient forcément d'une des options passées : on retrouve l'option typée
          const option = options.find((o) => o.value === e.target.value);
          if (option) onValueChange(option.value);
        }}
        {...selectProps}
      >
        {options.map((o) => (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
      </select>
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
