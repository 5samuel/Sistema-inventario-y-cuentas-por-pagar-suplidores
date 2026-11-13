import { supabase } from '@/lib/supabase';
import type { Supplier } from './types';
import type { SupplierInput } from './schemas';
import type { Database } from '@/types/database';

type Row = Database['public']['Tables']['suppliers']['Row'];

function toDomain(row: Row): Supplier {
  return {
    id: row.id,
    idType: row.id_type,
    taxId: row.tax_id,
    legalName: row.legal_name,
    commercialName: row.commercial_name,
    address: row.address,
    phone: row.phone,
    email: row.email,
    mainContact: row.main_contact,
    paymentTerms: row.payment_terms,
    creditDays: row.credit_days,
    currency: row.currency,
    bankAccount: row.bank_account,
    status: row.status,
    notes: row.notes,
    createdAt: row.created_at,
  };
}

/** Convierte cadenas vacías del formulario en null para la BD. */
function nullify(v: string | undefined): string | null {
  return v && v.trim().length > 0 ? v.trim() : null;
}

export interface SupplierFilters {
  search?: string;
  status?: string;
  page: number;
  pageSize: number;
}

export const suppliersService = {
  async list(filters: SupplierFilters) {
    let query = supabase
      .from('suppliers')
      .select('*', { count: 'exact' })
      .is('deleted_at', null);

    if (filters.status) query = query.eq('status', filters.status);
    if (filters.search) {
      const term = `%${filters.search}%`;
      query = query.or(
        `legal_name.ilike.${term},commercial_name.ilike.${term},tax_id.ilike.${term}`,
      );
    }

    const from = (filters.page - 1) * filters.pageSize;
    query = query
      .order('legal_name', { ascending: true })
      .range(from, from + filters.pageSize - 1);

    const { data, error, count } = await query;
    if (error) throw error;
    return {
      items: (data ?? []).map(toDomain),
      total: count ?? 0,
    };
  },

  async create(input: SupplierInput, companyId: string): Promise<Supplier> {
    const payload: Database['public']['Tables']['suppliers']['Insert'] = {
        company_id: companyId,
        id_type: input.idType,
        tax_id: nullify(input.taxId),
        legal_name: input.legalName.trim(),
        commercial_name: nullify(input.commercialName),
        address: nullify(input.address),
        phone: nullify(input.phone),
        email: nullify(input.email),
        main_contact: nullify(input.mainContact),
        payment_terms: nullify(input.paymentTerms),
        credit_days: input.creditDays,
        currency: input.currency.trim(),
        bank_account: nullify(input.bankAccount),
        status: input.status,
        notes: nullify(input.notes),
    };
    const { data, error } = await supabase
      .from('suppliers')
      .insert(payload)
      .select('*')
      .single();
    if (error) throw error;
    return toDomain(data);
  },

  async update(id: string, input: SupplierInput): Promise<Supplier> {
    const payload: Database['public']['Tables']['suppliers']['Update'] = {
        id_type: input.idType,
        tax_id: nullify(input.taxId),
        legal_name: input.legalName.trim(),
        commercial_name: nullify(input.commercialName),
        address: nullify(input.address),
        phone: nullify(input.phone),
        email: nullify(input.email),
        main_contact: nullify(input.mainContact),
        payment_terms: nullify(input.paymentTerms),
        credit_days: input.creditDays,
        currency: input.currency.trim(),
        bank_account: nullify(input.bankAccount),
        status: input.status,
        notes: nullify(input.notes),
    };
    const { data, error } = await supabase
      .from('suppliers')
      .update(payload)
      .eq('id', id)
      .select('*')
      .single();
    if (error) throw error;
    return toDomain(data);
  },

  /** Borrado lógico vía RPC SECURITY DEFINER (evita conflicto RLS-SELECT). */
  async softDelete(id: string): Promise<void> {
    const { error } = await supabase.rpc('soft_delete_record', {
      p_table: 'suppliers',
      p_id: id,
      p_permission: 'suppliers.manage',
    });
    if (error) throw error;
  },
};
