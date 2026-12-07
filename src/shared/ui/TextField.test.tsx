import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { createRef } from 'react';
import { TextField } from './TextField';

describe('<TextField />', () => {
  it('associe le label au champ et transmet les props natives', async () => {
    const onChange = jest.fn();
    render(<TextField label="Adresse e-mail" type="email" onChange={onChange} />);

    const input = screen.getByLabelText('Adresse e-mail');
    expect(input).toHaveAttribute('type', 'email');
    await userEvent.type(input, 'a');
    expect(onChange).toHaveBeenCalledTimes(1);
  });

  it('signale une erreur : aria-invalid, description accessible et alerte', () => {
    render(<TextField label="Montant" error="Saisissez un montant positif, par exemple 12,50." />);

    const input = screen.getByLabelText('Montant');
    expect(input).toHaveAttribute('aria-invalid', 'true');
    expect(input).toHaveAccessibleDescription('Saisissez un montant positif, par exemple 12,50.');
    expect(screen.getByRole('alert')).toHaveTextContent('Saisissez un montant positif');
  });

  it('n’est pas marqué invalide sans erreur', () => {
    render(<TextField label="Montant" />);
    expect(screen.getByLabelText('Montant')).not.toHaveAttribute('aria-invalid');
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  });

  it('relie l’aide au champ, en plus de l’erreur', () => {
    render(<TextField label="Montant" hint="Deux décimales au plus." error="Montant invalide." />);
    expect(screen.getByLabelText('Montant')).toHaveAccessibleDescription('Montant invalide. Deux décimales au plus.');
  });

  it('garde un nom accessible quand le label est masqué', () => {
    render(<TextField label="Rechercher un commerçant ou une ville" type="search" hideLabel />);
    expect(screen.getByRole('searchbox', { name: 'Rechercher un commerçant ou une ville' })).toBeInTheDocument();
  });

  it('n’annonce pas le suffixe dans le nom du champ', () => {
    render(<TextField label="Montant" suffix="€" />);
    expect(screen.getByRole('textbox', { name: 'Montant' })).toBeInTheDocument();
  });

  it('transmet sa ref à l’input (compatible avec register de React Hook Form)', () => {
    const ref = createRef<HTMLInputElement>();
    render(<TextField label="Mot de passe" type="password" ref={ref} />);
    expect(ref.current).toBe(screen.getByLabelText('Mot de passe'));
  });
});
