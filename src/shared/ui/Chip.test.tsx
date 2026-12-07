import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { createRef } from 'react';
import { Chip } from './Chip';

describe('<Chip />', () => {
  it('est un bouton bascule : aria-pressed suit la prop pressed', () => {
    const { rerender } = render(
      <Chip pressed={false} onClick={jest.fn()}>
        Boulangeries
      </Chip>,
    );
    const chip = screen.getByRole('button', { name: 'Boulangeries' });
    expect(chip).toHaveAttribute('aria-pressed', 'false');

    rerender(
      <Chip pressed onClick={jest.fn()}>
        Boulangeries
      </Chip>,
    );
    expect(chip).toHaveAttribute('aria-pressed', 'true');
  });

  it('appelle onClick au clic', async () => {
    const onClick = jest.fn();
    render(
      <Chip pressed={false} onClick={onClick}>
        Favoris uniquement
      </Chip>,
    );
    await userEvent.click(screen.getByRole('button', { name: 'Favoris uniquement' }));
    expect(onClick).toHaveBeenCalledTimes(1);
  });

  it('ne soumet pas le formulaire qui le contient (type="button")', () => {
    render(
      <Chip pressed={false} onClick={jest.fn()}>
        Culture
      </Chip>,
    );
    expect(screen.getByRole('button', { name: 'Culture' })).toHaveAttribute('type', 'button');
  });

  it('transmet sa ref au bouton (pour y replacer le focus)', () => {
    const ref = createRef<HTMLButtonElement>();
    render(
      <Chip pressed={false} onClick={jest.fn()} ref={ref}>
        Shopping
      </Chip>,
    );
    expect(ref.current).toBe(screen.getByRole('button', { name: 'Shopping' }));
  });
});
