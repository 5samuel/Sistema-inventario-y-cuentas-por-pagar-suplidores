import { z } from 'zod';

export const supplierSchema = z.object({
  idType: z.enum(['rnc', 'cedula', 'passport', 'other']),
  taxId: z
    .string()
    .trim()
    .max(30, 'Máximo 30 caracteres.')
    .optional()
    .or(z.literal('')),
  legalName: z
    .string()
    .trim()
    .min(1, 'La razón social es obligatoria.')
    .max(200, 'Máximo 200 caracteres.'),
  commercialName: z.string().trim().max(200).optional().or(z.literal('')),
  address: z.string().trim().max(300).optional().or(z.literal('')),
  phone: z.string().trim().max(50).optional().or(z.literal('')),
  email: z
    .string()
    .trim()
    .email('Correo inválido.')
    .optional()
    .or(z.literal('')),
  mainContact: z.string().trim().max(150).optional().or(z.literal('')),
  paymentTerms: z.string().trim().max(100).optional().or(z.literal('')),
  creditDays: z.coerce
    .number()
    .int('Debe ser un número entero.')
    .min(0, 'No puede ser negativo.')
    .max(365, 'Máximo 365 días.'),
  currency: z.string().trim().min(1, 'La moneda es obligatoria.').max(10),
  bankAccount: z.string().trim().max(50).optional().or(z.literal('')),
  status: z.enum(['active', 'suspended', 'inactive']),
  notes: z.string().trim().max(1000).optional().or(z.literal('')),
});

export type SupplierInput = z.infer<typeof supplierSchema>;
