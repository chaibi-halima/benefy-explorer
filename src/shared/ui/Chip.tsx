import clsx from 'clsx';
import type { ButtonHTMLAttributes, Ref } from 'react';
import styles from './Chip.module.scss';

export interface ChipProps extends Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'type' | 'aria-pressed'> {
  /** Un chip est toujours une bascule : son état est annoncé par `aria-pressed`. */
  pressed: boolean;
  ref?: Ref<HTMLButtonElement>;
}

/** Bouton bascule en forme de pastille (filtres). Pour une action simple, utiliser `Button`. */
export function Chip({ pressed, className, ref, ...buttonProps }: ChipProps) {
  return (
    <button
      ref={ref}
      // type="button" : dans un formulaire, un chip ne doit jamais le soumettre
      type="button"
      className={clsx(styles.chip, className)}
      aria-pressed={pressed}
      {...buttonProps}
    />
  );
}
