import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { createRef } from 'react';
import type { BenefitType } from '@/api/types';
import { Select } from './Select';

const options: { value: BenefitType | ''; label: string }[] = [
  { value: '', label: 'Tous' },
  { value: 'meal', label: 'Repas' },
  { value: 'gift', label: 'Cadeaux' },
];

describe('<Select />', () => {
  it('affiche les options et renvoie la valeur choisie', async () => {
    const onValueChange = jest.fn();
    render(<Select label="Avantage" value="" options={options} onValueChange={onValueChange} />);

    const select = screen.getByLabelText('Avantage');
    expect(screen.getAllByRole('option').map((o) => o.textContent)).toEqual(['Tous', 'Repas', 'Cadeaux']);

    await userEvent.selectOptions(select, 'Cadeaux');
    expect(onValueChange).toHaveBeenCalledWith('gift');
  });

  it('affiche la valeur courante', () => {
    render(<Select label="Avantage" value="meal" options={options} onValueChange={jest.fn()} />);
    expect(screen.getByLabelText('Avantage')).toHaveValue('meal');
  });

  it('signale une erreur : aria-invalid, description accessible et alerte', () => {
    render(
      <Select
        label="Vers"
        value="meal"
        options={options}
        onValueChange={jest.fn()}
        error="Choisissez un solde différent de la source."
      />,
    );

    const select = screen.getByLabelText('Vers');
    expect(select).toHaveAttribute('aria-invalid', 'true');
    expect(select).toHaveAccessibleDescription('Choisissez un solde différent de la source.');
    expect(screen.getByRole('alert')).toBeInTheDocument();
  });

  it('transmet sa ref au select', () => {
    const ref = createRef<HTMLSelectElement>();
    render(<Select label="Trier par" value="" options={options} onValueChange={jest.fn()} ref={ref} />);
    expect(ref.current).toBe(screen.getByLabelText('Trier par'));
  });
});
