import { supabase } from '@/lib/supabase';

export interface AuditEntry {
  id: number;
  tableName: string;
  recordId: string | null;
  operation: 'INSERT' | 'UPDATE' | 'DELETE';
  changedFields: string[] | null;
  performedBy: string | null;
  performedByName: string | null;
  performedAt: string;
}

interface Row {
  id: number;
  table_name: string;
  record_id: string | null;
  operation: 'INSERT' | 'UPDATE' | 'DELETE';
  changed_fields: string[] | null;
  performed_by: string | null;
  performed_at: string;
}

// Nombres legibles de las tablas auditadas.
export const TABLE_LABELS: Record<string, string> = {
  products: 'Productos',
  suppliers: 'Suplidores',
  warehouses: 'Almacenes',
  purchase_requests: 'Solicitudes de compra',
  purchase_orders: 'Órdenes de compra',
  goods_receipts: 'Recepciones',
  inventory_adjustments: 'Ajustes de inventario',
  stock_counts: 'Conteos físicos',
  warehouse_transfers: 'Transferencias',
  dispatch_orders: 'Pedidos de despacho',
  dispatch_returns: 'Devoluciones',
  supplier_invoices: 'Facturas de suplidores',
  supplier_payments: 'Pagos a suplidores',
};

export interface AuditFilters {
  tableName?: string;
  operation?: string;
  page: number;
  pageSize: number;
}

export const auditService = {
  async list(filters: AuditFilters) {
    let query = supabase
      .from('audit_logs')
      .select(
        'id, table_name, record_id, operation, changed_fields, performed_by, performed_at',
        { count: 'exact' },
      );
    if (filters.tableName) query = query.eq('table_name', filters.tableName);
    if (filters.operation) query = query.eq('operation', filters.operation);

    const from = (filters.page - 1) * filters.pageSize;
    const { data, error, count } = await query
      .order('performed_at', { ascending: false })
      .range(from, from + filters.pageSize - 1)
      .returns<Row[]>();
    if (error) throw error;

    // Resuelve los nombres de los usuarios en una sola consulta adicional.
    const userIds = [...new Set((data ?? []).map((r) => r.performed_by).filter(Boolean))] as string[];
    const nameById = new Map<string, string>();
    if (userIds.length > 0) {
      const { data: profiles } = await supabase
        .from('profiles')
        .select('id, full_name, email')
        .in('id', userIds)
        .returns<Array<{ id: string; full_name: string | null; email: string }>>();
      for (const p of profiles ?? []) {
        nameById.set(p.id, p.full_name || p.email);
      }
    }

    const items: AuditEntry[] = (data ?? []).map((r) => ({
      id: r.id,
      tableName: r.table_name,
      recordId: r.record_id,
      operation: r.operation,
      changedFields: r.changed_fields,
      performedBy: r.performed_by,
      performedByName: r.performed_by ? nameById.get(r.performed_by) ?? null : null,
      performedAt: r.performed_at,
    }));
    return { items, total: count ?? 0 };
  },
};
