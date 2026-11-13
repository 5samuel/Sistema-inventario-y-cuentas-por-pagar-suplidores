import { z } from 'zod';

export const warehouseSchema = z.object({
  branchId: z.string().optional().or(z.literal('')),
  code: z
    .string()
    .trim()
    .min(1, 'El código es obligatorio.')
    .max(30, 'Máximo 30 caracteres.'),
  name: z
    .string()
    .trim()
    .min(1, 'El nombre es obligatorio.')
    .max(150, 'Máximo 150 caracteres.'),
  description: z.string().trim().max(500).optional().or(z.literal('')),
  address: z.string().trim().max(300).optional().or(z.literal('')),
  responsible: z.string().trim().max(150).optional().or(z.literal('')),
  status: z.enum(['active', 'inactive', 'suspended']),
});

export type WarehouseFormInput = z.infer<typeof warehouseSchema>;
