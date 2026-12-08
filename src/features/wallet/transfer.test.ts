import { z } from 'zod';
import { wallets } from '@/mocks/data';
import { createTransferSchema } from './transfer';

const schema = createTransferSchema(wallets);
const fieldErrors = (input: unknown) => {
  const result = schema.safeParse(input);
  return result.success ? {} : z.flattenError(result.error).fieldErrors;
};

describe('createTransferSchema', () => {
  it('accepte un montant à la française et le convertit en nombre', () => {
    const result = schema.safeParse({ from: 'meal', to: 'gift', amount: ' 12,50 ' });
    expect(result.success && result.data).toEqual({ from: 'meal', to: 'gift', amount: 12.5 });
  });

  it.each(['', 'abc', '0', '-5', '1,234', '12,'])('refuse le montant « %s »', (amount) => {
    expect(fieldErrors({ from: 'meal', to: 'gift', amount })).toEqual({
      amount: ['Saisissez un montant positif, par exemple 12,50.'],
    });
  });

  it('refuse un montant supérieur au solde de la source, au centime près', () => {
    // Repas : 142,50 €
    expect(fieldErrors({ from: 'meal', to: 'gift', amount: '142,50' })).toEqual({});
    expect(fieldErrors({ from: 'meal', to: 'gift', amount: '142,51' }).amount?.[0]).toMatch(
      /^Montant supérieur au solde disponible \(142,50\s€\)\.$/,
    );
  });

  it('refuse un transfert vers le même solde, en signalant l’erreur sur « Vers »', () => {
    expect(fieldErrors({ from: 'meal', to: 'meal', amount: '10' })).toEqual({
      to: ['Choisissez un solde différent de la source.'],
    });
  });

  it('signale les deux erreurs à la fois', () => {
    expect(Object.keys(fieldErrors({ from: 'meal', to: 'meal', amount: '500' }))).toEqual(['to', 'amount']);
  });
});
