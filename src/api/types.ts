import { z } from 'zod';

/**
 * Contrat de l'API REST (JSON), partagé entre le front et les mocks MSW.
 * Les schémas zod sont la source de vérité : les types TypeScript en sont déduits (`z.infer`),
 * et `apiFetch` valide chaque réponse avec eux. Le contrat n'est plus « supposé » par un `as T`.
 */

export const benefitTypeSchema = z.enum(['meal', 'gift', 'mobility']);
export type BenefitType = z.infer<typeof benefitTypeSchema>;

export const walletSchema = z.object({
  benefit: benefitTypeSchema,
  label: z.string(),
  /** Solde en euros */
  balance: z.number(),
  /** Plafond journalier (ex : 25 € pour le titre-restaurant), null si aucun */
  dailyLimit: z.number().nullable(),
  /** Date d'expiration ISO des fonds, null si aucune */
  expiresAt: z.string().nullable(),
});
export type Wallet = z.infer<typeof walletSchema>;

/**
 * POST /api/wallets/transfer → 200 avec la liste des soldes à jour (Wallet[]).
 * Erreurs 422 : `INSUFFICIENT_FUNDS` (solde insuffisant), `INVALID_TRANSFER` (montant ≤ 0, même solde).
 * Corps de requête : pas validé côté front (c'est nous qui l'écrivons), d'où une simple interface.
 */
export interface TransferRequest {
  from: BenefitType;
  to: BenefitType;
  /** Montant en euros, 2 décimales au plus */
  amount: number;
}

export const transactionKindSchema = z.enum(['debit', 'credit']);
export type TransactionKind = z.infer<typeof transactionKindSchema>;

export const transactionSchema = z.object({
  id: z.string(),
  benefit: benefitTypeSchema,
  kind: transactionKindSchema,
  amount: z.number(),
  merchantName: z.string(),
  /** Date ISO */
  date: z.string(),
});
export type Transaction = z.infer<typeof transactionSchema>;

export const merchantCategorySchema = z.enum(['restaurant', 'grocery', 'bakery', 'transport', 'culture', 'shopping']);
export type MerchantCategory = z.infer<typeof merchantCategorySchema>;

export const merchantSchema = z.object({
  id: z.string(),
  name: z.string(),
  category: merchantCategorySchema,
  city: z.string(),
  address: z.string(),
  /** Distance en mètres depuis la position (fictive) de l'utilisateur */
  distance: z.number(),
  acceptedBenefits: z.array(benefitTypeSchema),
  rating: z.number().min(0).max(5),
  /** Remise en %, null si aucune offre */
  discount: z.number().nullable(),
});
export type Merchant = z.infer<typeof merchantSchema>;

/** Une page de résultats : schéma générique, paramétré par le schéma d'un élément. */
export const paginatedSchema = <T extends z.ZodType>(item: T) =>
  z.object({
    items: z.array(item),
    page: z.number(),
    pageSize: z.number(),
    total: z.number(),
  });
export interface Paginated<T> {
  items: T[];
  page: number;
  pageSize: number;
  total: number;
}

export const userSchema = z.object({
  id: z.string(),
  firstName: z.string(),
  lastName: z.string(),
  email: z.string(),
  company: z.string(),
});
export type User = z.infer<typeof userSchema>;

export const loginResponseSchema = z.object({
  token: z.string(),
  user: userSchema,
});
export type LoginResponse = z.infer<typeof loginResponseSchema>;

export const apiErrorBodySchema = z.object({
  code: z.string(),
  message: z.string(),
});
export type ApiErrorBody = z.infer<typeof apiErrorBodySchema>;
