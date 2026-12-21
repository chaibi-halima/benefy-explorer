import clsx from 'clsx';
import type { ButtonHTMLAttributes, Ref } from 'react';
import styles from './Button.module.scss';

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'ghost';
  loading?: boolean;
  fullWidth?: boolean;
  /** React 19 : prop ordinaire, pour donner le focus au bouton depuis le parent. */
  ref?: Ref<HTMLButtonElement>;
}

export function Button({ variant = 'primary', loading, fullWidth, disabled, className, children, ref, ...rest }: ButtonProps) {
  return (
    <button
      ref={ref}
      className={clsx(styles.button, styles[variant], fullWidth && styles.full, className)}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      {...rest}
    >
      {loading ? <span className={styles.spinner} aria-hidden="true" /> : null}
      {children}
    </button>
  );
}
