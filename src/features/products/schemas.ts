import { z } from 'zod';

const optionalUuid = z
  .string()
  .uuid('Selección inválida.')
  .optional()
  .or(z.literal(''));

const nonNegative = z.coerce
  .number()
  .min(0, 'No puede ser negativo.')
  .default(0);

export const productSchema = z
  .object({
    internalCode: z
      .string()
      .trim()
      .min(1, 'El código interno es obligatorio.')
      .max(50, 'Máximo 50 caracteres.'),
    barcode: z.string().trim().max(50).optional().or(z.literal('')),
    name: z
      .string()
      .trim()
      .min(1, 'El nombre es obligatorio.')
      .max(200, 'Máximo 200 caracteres.'),
    description: z.string().trim().max(1000).optional().or(z.literal('')),
    categoryId: optionalUuid,
    brandId: optionalUuid,
    unitId: optionalUuid,
    productType: z.enum(['good', 'service', 'consumable']),
    tracksInventory: z.boolean(),
    tracksLot: z.boolean(),
    tracksExpiry: z.boolean(),
    minStock: nonNegative,
    maxStock: nonNegative,
    reorderPoint: nonNegative,
    lastCost: nonNegative,
    referencePrice: nonNegative,
    weight: z.coerce.number().min(0).optional().or(z.literal('')),
    volume: z.coerce.number().min(0).optional().or(z.literal('')),
    status: z.enum(['active', 'inactive', 'suspended']),
  })
  .refine(
    (d) => d.maxStock === 0 || d.maxStock >= d.minStock,
    {
      message: 'El stock máximo debe ser mayor o igual al mínimo.',
      path: ['maxStock'],
    },
  );

export type ProductInput = z.infer<typeof productSchema>;
