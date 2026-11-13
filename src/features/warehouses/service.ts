import { supabase } from '@/lib/supabase';
import type { Database } from '@/types/database';

export interface Branch {
  id: string;
  code: string;
  name: string;
}

export interface Warehouse {
  id: string;
  branchId: string | null;
  branchName: string | null;
  code: string;
  name: string;
  description: string | null;
  address: string | null;
  responsible: string | null;
  status: string;
}

interface WarehouseRow {
  id: string;
  branch_id: string | null;
  code: string;
  name: string;
  description: string | null;
  address: string | null;
  responsible: string | null;
  status: string;
  branches: { name: string } | null;
}

function toDomain(row: WarehouseRow): Warehouse {
  return {
    id: row.id,
    branchId: row.branch_id,
    branchName: row.branches?.name ?? null,
    code: row.code,
    name: row.name,
    description: row.description,
    address: row.address,
    responsible: row.responsible,
    status: row.status,
  };
}

export interface WarehouseInput {
  branchId: string;
  code: string;
  name: string;
  description: string;
  address: string;
  responsible: string;
  status: string;
}

function toRow(input: WarehouseInput) {
  return {
    branch_id: input.branchId || null,
    code: input.code.trim(),
    name: input.name.trim(),
    description: input.description.trim() || null,
    address: input.address.trim() || null,
    responsible: input.responsible.trim() || null,
    status: input.status,
  };
}

export const warehousesService = {
  async listBranches(): Promise<Branch[]> {
    const { data, error } = await supabase
      .from('branches')
      .select('id, code, name')
      .order('name');
    if (error) throw error;
    return (data ?? []) as Branch[];
  },

  async list(): Promise<Warehouse[]> {
    const { data, error } = await supabase
      .from('warehouses')
      .select(
        'id, branch_id, code, name, description, address, responsible, status, branches(name)',
      )
      .is('deleted_at', null)
      .order('name')
      .returns<WarehouseRow[]>();
    if (error) throw error;
    return (data ?? []).map(toDomain);
  },

  async create(input: WarehouseInput, companyId: string): Promise<Warehouse> {
    const payload: Database['public']['Tables']['warehouses']['Insert'] = {
      company_id: companyId,
      ...toRow(input),
    };
    const { data, error } = await supabase
      .from('warehouses')
      .insert(payload)
      .select(
        'id, branch_id, code, name, description, address, responsible, status, branches(name)',
      )
      .single<WarehouseRow>();
    if (error) throw error;
    return toDomain(data);
  },

  async update(id: string, input: WarehouseInput): Promise<Warehouse> {
    const payload: Database['public']['Tables']['warehouses']['Update'] = toRow(input);
    const { data, error } = await supabase
      .from('warehouses')
      .update(payload)
      .eq('id', id)
      .select(
        'id, branch_id, code, name, description, address, responsible, status, branches(name)',
      )
      .single<WarehouseRow>();
    if (error) throw error;
    return toDomain(data);
  },

  async softDelete(id: string): Promise<void> {
    const { error } = await supabase.rpc('soft_delete_record', {
      p_table: 'warehouses',
      p_id: id,
      p_permission: 'warehouses.manage',
    });
    if (error) throw error;
  },
};
