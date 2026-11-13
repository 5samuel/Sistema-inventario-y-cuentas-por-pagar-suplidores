import { supabase } from '@/lib/supabase';
import type { TransferStatus } from '@/types/database';
import { useCompanyId } from '@/hooks/use-company-id';

export interface TransferLine {
  id: string;
  productId: string;
  productName: string;
  productCode: string;
  quantity: number;
  receivedQty: number;
}

export interface Transfer {
  id: string;
  documentNumber: string | null;
  sourceWarehouseId: string;
  sourceWarehouseName: string;
  destWarehouseId: string;
  destWarehouseName: string;
  status: TransferStatus;
  notes: string | null;
  createdAt: string;
  lines?: TransferLine[];
}

interface TransferRow {
  id: string;
  document_number: string | null;
  source_warehouse_id: string;
  dest_warehouse_id: string;
  status: TransferStatus;
  notes: string | null;
  created_at: string;
  source: { name: string } | null;
  dest: { name: string } | null;
}

const LIST_SELECT =
  'id, document_number, source_warehouse_id, dest_warehouse_id, status, notes, created_at, source:warehouses!warehouse_transfers_source_warehouse_id_fkey(name), dest:warehouses!warehouse_transfers_dest_warehouse_id_fkey(name)';

function toDomain(row: TransferRow): Transfer {
  return {
    id: row.id,
    documentNumber: row.document_number,
    sourceWarehouseId: row.source_warehouse_id,
    sourceWarehouseName: row.source?.name ?? '',
    destWarehouseId: row.dest_warehouse_id,
    destWarehouseName: row.dest?.name ?? '',
    status: row.status,
    notes: row.notes,
    createdAt: row.created_at,
  };
}

export interface NewTransferLine {
  productId: string;
  quantity: number;
}

export const transfersService = {
  async list(status?: string) {
    let query = supabase.from('warehouse_transfers').select(LIST_SELECT);
    if (status) query = query.eq('status', status);
    const { data, error } = await query
      .order('created_at', { ascending: false })
      .returns<TransferRow[]>();
    if (error) throw error;
    return (data ?? []).map(toDomain);
  },

  async getLines(transferId: string): Promise<TransferLine[]> {
    const { data, error } = await supabase
      .from('warehouse_transfer_lines')
      .select('id, product_id, quantity, received_qty, products(internal_code, name)')
      .eq('transfer_id', transferId)
      .returns<
        Array<{
          id: string;
          product_id: string;
          quantity: number;
          received_qty: number;
          products: { internal_code: string; name: string } | null;
        }>
      >();
    if (error) throw error;
    return (data ?? []).map((l) => ({
      id: l.id,
      productId: l.product_id,
      productName: l.products?.name ?? '',
      productCode: l.products?.internal_code ?? '',
      quantity: l.quantity,
      receivedQty: l.received_qty,
    }));
  },

  async create(
    input: {
      sourceWarehouseId: string;
      destWarehouseId: string;
      notes: string;
      lines: NewTransferLine[];
    },
    companyId: string,
  ): Promise<string> {
    // Genera el correlativo y crea cabecera + líneas.
    const { data: docNumber, error: seqError } = await supabase.rpc(
      'next_document_number',
      { p_company_id: companyId, p_doc_type: 'TRF', p_prefix: 'TRF' },
    );
    if (seqError) throw seqError;

    const { data: header, error: headerError } = await supabase
      .from('warehouse_transfers')
      .insert({
        company_id: companyId,
        document_number: docNumber,
        source_warehouse_id: input.sourceWarehouseId,
        dest_warehouse_id: input.destWarehouseId,
        status: 'approved',
        notes: input.notes || null,
      })
      .select('id')
      .single();
    if (headerError) throw headerError;

    const lines = input.lines.map((l) => ({
      company_id: companyId,
      transfer_id: header.id,
      product_id: l.productId,
      quantity: l.quantity,
    }));
    const { error: linesError } = await supabase
      .from('warehouse_transfer_lines')
      .insert(lines);
    if (linesError) throw linesError;

    return header.id;
  },

  async ship(transferId: string): Promise<void> {
    const { error } = await supabase.rpc('ship_transfer', {
      p_transfer_id: transferId,
    });
    if (error) throw error;
  },

  async receive(
    transferId: string,
    lines: { line_id: string; qty: number }[],
  ): Promise<void> {
    const { error } = await supabase.rpc('receive_transfer', {
      p_transfer_id: transferId,
      p_lines: lines,
    });
    if (error) throw error;
  },
};

export { useCompanyId };
