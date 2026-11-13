import { supabase } from '@/lib/supabase';

export interface DashboardKpis {
  activeProducts: number;
  inventoryValue: number;
  lowStockCount: number;
  outOfStockCount: number;
  pendingPoCount: number;
  pendingDispatchCount: number;
  openInvoicesCount: number;
  payableBalance: number;
  overdueBalance: number;
}

export interface PurchaseMonth {
  month: string;
  orderCount: number;
  total: number;
}

export interface ApAging {
  current: number;
  d1_30: number;
  d31_60: number;
  d61_90: number;
  over90: number;
}

export const dashboardService = {
  async kpis(): Promise<DashboardKpis> {
    const { data, error } = await supabase.rpc('dashboard_kpis');
    if (error) throw error;
    const k = data?.[0];
    return {
      activeProducts: Number(k?.active_products ?? 0),
      inventoryValue: Number(k?.inventory_value ?? 0),
      lowStockCount: Number(k?.low_stock_count ?? 0),
      outOfStockCount: Number(k?.out_of_stock_count ?? 0),
      pendingPoCount: Number(k?.pending_po_count ?? 0),
      pendingDispatchCount: Number(k?.pending_dispatch_count ?? 0),
      openInvoicesCount: Number(k?.open_invoices_count ?? 0),
      payableBalance: Number(k?.payable_balance ?? 0),
      overdueBalance: Number(k?.overdue_balance ?? 0),
    };
  },

  async purchasesByMonth(): Promise<PurchaseMonth[]> {
    const { data, error } = await supabase.rpc('report_purchases_by_month');
    if (error) throw error;
    type Row = { month: string; order_count: number; total: number };
    return ((data ?? []) as Row[]).map((r) => ({
      month: r.month,
      orderCount: Number(r.order_count),
      total: Number(r.total),
    }));
  },

  async apAging(): Promise<ApAging> {
    const { data, error } = await supabase.rpc('report_ap_aging');
    if (error) throw error;
    const a = data?.[0];
    return {
      current: Number(a?.bucket_current ?? 0),
      d1_30: Number(a?.bucket_1_30 ?? 0),
      d31_60: Number(a?.bucket_31_60 ?? 0),
      d61_90: Number(a?.bucket_61_90 ?? 0),
      over90: Number(a?.bucket_over_90 ?? 0),
    };
  },
};
