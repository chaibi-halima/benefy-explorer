import { useState, type FormEvent } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { ApiError } from '@/api/client';
import { loadWalletPage } from '@/features/wallet/loadWalletPage';
import { Button } from '@/shared/ui/Button';
import { TextField } from '@/shared/ui/TextField';
import { useAuthStore } from './authStore';
import styles from './LoginPage.module.scss';

export function LoginPage() {
  const login = useAuthStore((s) => s.login);
  const navigate = useNavigate();
  const location = useLocation();
  const [email, setEmail] = useState('camille@demo.fr');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      await login(email, password);
      const from = (location.state as { from?: string } | null)?.from ?? '/';
      navigate(from, { replace: true });
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Une erreur est survenue');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <main className={styles.page}>
      <form
        className={styles.card}
        onSubmit={handleSubmit}
        // Précharge l'accueil pendant la saisie (PERF-1) : le chunk est là quand la connexion aboutit.
        // `onFocus` remonte depuis les champs ; les appels suivants ne coûtent rien, import() est mis en cache.
        onFocus={() => void loadWalletPage()}
        noValidate
        aria-describedby="login-hint"
      >
        <h1 className={styles.title}>Benefy</h1>
        <p id="login-hint" className={styles.hint}>
          Compte de démo : <code>camille@demo.fr</code> / <code>demo1234</code>
        </p>

        <TextField
          label="Adresse e-mail"
          type="email"
          autoComplete="email"
          required
          value={email}
          onChange={(e) => setEmail(e.target.value)}
        />
        <TextField
          label="Mot de passe"
          type="password"
          autoComplete="current-password"
          required
          value={password}
          onChange={(e) => setPassword(e.target.value)}
        />

        {error && (
          <p role="alert" className={styles.error}>
            {error}
          </p>
        )}

        <Button type="submit" loading={submitting} fullWidth>
          Se connecter
        </Button>
      </form>
    </main>
  );
}
