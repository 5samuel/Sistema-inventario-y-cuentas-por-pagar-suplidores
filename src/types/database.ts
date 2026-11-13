/**
 * Tipos de la base de datos.
 *
 * En un proyecto real se regeneran con:
 *   supabase gen types typescript --project-id <id> > src/types/database.ts
 *
 * Aquí se definen a mano los tipos de la capa de seguridad de la Fase 1,
 * alineados con las migraciones SQL de supabase/migrations.
 */

export type UserStatus = 'active' | 'inactive' | 'blocked';
export type GenericStatus = 'active' | 'inactive' | 'suspended';
export type ProductType = 'good' | 'service' | 'consumable';
export type ProductStatus = 'active' | 'inactive' | 'suspended';
export type SupplierStatus = 'active' | 'suspended' | 'inactive';
export type SupplierIdType = 'rnc' | 'cedula' | 'passport' | 'other';
export type MovementDirection = 'in' | 'out';
export type MovementType =
  | 'receipt' | 'adjustment_in' | 'adjustment_out' | 'transfer_out'
  | 'transfer_in' | 'count_adjustment' | 'dispatch' | 'initial';
export type AdjustmentType =
  | 'entry' | 'exit' | 'correction' | 'loss' | 'damage'
  | 'expiry' | 'donation' | 'internal_use' | 'count_difference';
export type AdjustmentStatus =
  | 'draft' | 'pending_approval' | 'approved' | 'applied' | 'rejected' | 'cancelled';
export type CountStatus =
  | 'scheduled' | 'in_progress' | 'pending_review' | 'finished' | 'cancelled';
export type TransferStatus =
  | 'draft' | 'pending_approval' | 'approved' | 'preparing'
  | 'in_transit' | 'partially_received' | 'received' | 'rejected' | 'cancelled';
export type PurchaseRequestStatus =
  | 'draft' | 'requested' | 'in_review' | 'approved'
  | 'rejected' | 'converted' | 'cancelled';
export type PurchaseOrderStatus =
  | 'draft' | 'pending_approval' | 'approved' | 'rejected'
  | 'partially_received' | 'received' | 'closed' | 'cancelled';
export type RequestPriority = 'low' | 'normal' | 'high' | 'urgent';
export type GoodsReceiptStatus = 'draft' | 'confirmed' | 'cancelled';
export type DispatchStatus =
  | 'draft' | 'pending_approval' | 'approved' | 'preparing'
  | 'dispatched' | 'delivered' | 'partially_returned' | 'returned'
  | 'rejected' | 'cancelled';
export type ReturnStatus = 'draft' | 'confirmed' | 'cancelled';
export type InvoiceStatus =
  | 'draft' | 'pending' | 'partially_paid' | 'paid' | 'cancelled' | 'void';
export type PaymentMethod = 'cash' | 'transfer' | 'check' | 'card' | 'credit_note' | 'other';
export type PaymentStatus = 'draft' | 'applied' | 'cancelled';
export type NotificationType = 'info' | 'warning' | 'success' | 'error';

export interface Database {
  public: {
    Tables: {
      companies: {
        Row: {
          id: string;
          code: string;
          name: string;
          tax_id: string | null;
          status: string;
          created_at: string;
          updated_at: string;
          deleted_at: string | null;
        };
        Insert: {
          id?: string;
          code: string;
          name: string;
          tax_id?: string | null;
          status?: string;
        };
        Update: Partial<Database['public']['Tables']['companies']['Insert']>;
        Relationships: [];
      };
      branches: {
        Row: {
          id: string;
          company_id: string;
          code: string;
          name: string;
          address: string | null;
          status: string;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          company_id: string;
          code: string;
          name: string;
          address?: string | null;
          status?: string;
        };
        Update: Partial<Database['public']['Tables']['branches']['Insert']>;
        Relationships: [];
      };
      warehouses: {
        Row: {
          id: string;
          company_id: string;
          branch_id: string | null;
          code: string;
          name: string;
          description: string | null;
          address: string | null;
          responsible: string | null;
          status: string;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          company_id: string;
          branch_id?: string | null;
          code: string;
          name: string;
          description?: string | null;
          address?: string | null;
          responsible?: string | null;
          status?: string;
        };
        Update: Partial<Database['public']['Tables']['warehouses']['Insert']>;
        Relationships: [];
      };
      profiles: {
        Row: {
          id: string;
          company_id: string | null;
          full_name: string;
          email: string;
          avatar_url: string | null;
          status: UserStatus;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id: string;
          company_id?: string | null;
          full_name: string;
          email: string;
          avatar_url?: string | null;
          status?: UserStatus;
        };
        Update: Partial<Database['public']['Tables']['profiles']['Insert']>;
        Relationships: [];
      };
      roles: {
        Row: {
          id: string;
          company_id: string | null;
          code: string;
          name: string;
          description: string | null;
          is_system: boolean;
          created_at: string;
        };
        Insert: {
          id?: string;
          company_id?: string | null;
          code: string;
          name: string;
          description?: string | null;
          is_system?: boolean;
        };
        Update: Partial<Database['public']['Tables']['roles']['Insert']>;
        Relationships: [];
      };
      permissions: {
        Row: {
          id: string;
          code: string;
          module: string;
          description: string | null;
        };
        Insert: {
          id?: string;
          code: string;
          module: string;
          description?: string | null;
        };
        Update: Partial<Database['public']['Tables']['permissions']['Insert']>;
        Relationships: [];
      };
      categories: {
        Row: {
          id: string;
          company_id: string;
          code: string;
          name: string;
          description: string | null;
          status: GenericStatus;
          created_at: string;
          updated_at: string;
          deleted_at: string | null;
        };
        Insert: {
          id?: string;
          company_id: string;
          code: string;
          name: string;
          description?: string | null;
          status?: GenericStatus;
        };
        Update: Partial<Database['public']['Tables']['categories']['Insert']>;
        Relationships: [];
      };
      brands: {
        Row: {
          id: string;
          company_id: string;
          code: string;
          name: string;
          status: GenericStatus;
          created_at: string;
          updated_at: string;
          deleted_at: string | null;
        };
        Insert: {
          id?: string;
          company_id: string;
          code: string;
          name: string;
          status?: GenericStatus;
        };
        Update: Partial<Database['public']['Tables']['brands']['Insert']>;
        Relationships: [];
      };
      units_of_measure: {
        Row: {
          id: string;
          company_id: string;
          code: string;
          name: string;
          abbreviation: string;
          status: GenericStatus;
          created_at: string;
          updated_at: string;
          deleted_at: string | null;
        };
        Insert: {
          id?: string;
          company_id: string;
          code: string;
          name: string;
          abbreviation: string;
          status?: GenericStatus;
        };
        Update: Partial<
          Database['public']['Tables']['units_of_measure']['Insert']
        >;
      };
      products: {
        Row: {
          id: string;
          company_id: string;
          internal_code: string;
          barcode: string | null;
          name: string;
          description: string | null;
          category_id: string | null;
          brand_id: string | null;
          unit_id: string | null;
          product_type: ProductType;
          tracks_inventory: boolean;
          tracks_lot: boolean;
          tracks_expiry: boolean;
          min_stock: number;
          max_stock: number;
          reorder_point: number;
          last_cost: number;
          average_cost: number;
          reference_price: number;
          weight: number | null;
          volume: number | null;
          image_url: string | null;
          status: ProductStatus;
          created_at: string;
          updated_at: string;
          created_by: string | null;
          updated_by: string | null;
          deleted_at: string | null;
        };
        Insert: {
          id?: string;
          company_id: string;
          internal_code: string;
          barcode?: string | null;
          name: string;
          description?: string | null;
          category_id?: string | null;
          brand_id?: string | null;
          unit_id?: string | null;
          product_type?: ProductType;
          tracks_inventory?: boolean;
          tracks_lot?: boolean;
          tracks_expiry?: boolean;
          min_stock?: number;
          max_stock?: number;
          reorder_point?: number;
          last_cost?: number;
          average_cost?: number;
          reference_price?: number;
          weight?: number | null;
          volume?: number | null;
          image_url?: string | null;
          status?: ProductStatus;
          created_by?: string | null;
          updated_by?: string | null;
        };
        Update: Partial<Database['public']['Tables']['products']['Insert']>;
        Relationships: [];
      };
      suppliers: {
        Row: {
          id: string;
          company_id: string;
          id_type: SupplierIdType;
          tax_id: string | null;
          legal_name: string;
          commercial_name: string | null;
          address: string | null;
          phone: string | null;
          email: string | null;
          main_contact: string | null;
          payment_terms: string | null;
          credit_days: number;
          currency: string;
          bank_account: string | null;
          status: SupplierStatus;
          notes: string | null;
          created_at: string;
          updated_at: string;
          created_by: string | null;
          updated_by: string | null;
          deleted_at: string | null;
        };
        Insert: {
          id?: string;
          company_id: string;
          id_type?: SupplierIdType;
          tax_id?: string | null;
          legal_name: string;
          commercial_name?: string | null;
          address?: string | null;
          phone?: string | null;
          email?: string | null;
          main_contact?: string | null;
          payment_terms?: string | null;
          credit_days?: number;
          currency?: string;
          bank_account?: string | null;
          status?: SupplierStatus;
          notes?: string | null;
          created_by?: string | null;
          updated_by?: string | null;
        };
        Update: Partial<Database['public']['Tables']['suppliers']['Insert']>;
        Relationships: [];
      };
      role_permissions: {
        Row: { role_id: string; permission_id: string };
        Insert: { role_id: string; permission_id: string };
        Update: Partial<
          Database['public']['Tables']['role_permissions']['Insert']
        >;
      };
      user_roles: {
        Row: { user_id: string; role_id: string };
        Insert: { user_id: string; role_id: string };
        Update: Partial<Database['public']['Tables']['user_roles']['Insert']>;
        Relationships: [];
      };
      user_warehouses: {
        Row: { user_id: string; warehouse_id: string };
        Insert: { user_id: string; warehouse_id: string };
        Update: Partial<
          Database['public']['Tables']['user_warehouses']['Insert']
        >;
      };
    };
    Views: Record<string, never>;
    Functions: {
      current_user_permissions: {
        Args: Record<string, never>;
        Returns: { permission_code: string }[];
      };
      soft_delete_record: {
        Args: { p_table: string; p_id: string; p_permission: string };
        Returns: undefined;
      };
      apply_adjustment: {
        Args: { p_adjustment_id: string };
        Returns: undefined;
      };
      start_stock_count: {
        Args: { p_count_id: string };
        Returns: undefined;
      };
      finish_stock_count: {
        Args: { p_count_id: string };
        Returns: string;
      };
      ship_transfer: {
        Args: { p_transfer_id: string };
        Returns: undefined;
      };
      receive_transfer: {
        Args: { p_transfer_id: string; p_lines: unknown };
        Returns: undefined;
      };
      convert_request_to_order: {
        Args: { p_request_id: string; p_supplier_id: string; p_warehouse_id: string };
        Returns: string;
      };
      recalc_purchase_order_totals: {
        Args: { p_order_id: string };
        Returns: undefined;
      };
      approve_purchase_order: {
        Args: { p_order_id: string };
        Returns: undefined;
      };
      confirm_receipt: {
        Args: { p_receipt_id: string };
        Returns: undefined;
      };
      reserve_inventory: {
        Args: { p_company_id: string; p_product_id: string; p_warehouse_id: string; p_quantity: number };
        Returns: undefined;
      };
      approve_dispatch_order: {
        Args: { p_dispatch_id: string };
        Returns: undefined;
      };
      confirm_dispatch: {
        Args: { p_dispatch_id: string; p_carrier?: string; p_vehicle?: string; p_driver?: string };
        Returns: string;
      };
      mark_delivered: {
        Args: { p_dispatch_id: string };
        Returns: undefined;
      };
      process_return: {
        Args: { p_return_id: string };
        Returns: undefined;
      };
      apply_payment: {
        Args: { p_payment_id: string; p_applications: unknown };
        Returns: undefined;
      };
      recalc_invoice_status: {
        Args: { p_invoice_id: string };
        Returns: undefined;
      };
      supplier_statement: {
        Args: { p_supplier_id: string };
        Returns: {
          invoice_id: string;
          document_number: string | null;
          invoice_number: string;
          issue_date: string;
          due_date: string | null;
          total: number;
          paid_amount: number;
          balance: number;
          status: InvoiceStatus;
        }[];
      };
      dashboard_kpis: {
        Args: Record<string, never>;
        Returns: {
          active_products: number;
          inventory_value: number;
          low_stock_count: number;
          out_of_stock_count: number;
          pending_po_count: number;
          pending_dispatch_count: number;
          open_invoices_count: number;
          payable_balance: number;
          overdue_balance: number;
        }[];
      };
      report_inventory_valuation: {
        Args: { p_warehouse_id?: string };
        Returns: {
          product_id: string;
          product_code: string;
          product_name: string;
          warehouse_name: string;
          quantity: number;
          average_cost: number;
          total_value: number;
        }[];
      };
      report_low_stock: {
        Args: Record<string, never>;
        Returns: {
          product_id: string;
          product_code: string;
          product_name: string;
          warehouse_name: string;
          quantity: number;
          min_stock: number;
          reorder_point: number;
          deficit: number;
        }[];
      };
      report_ap_aging: {
        Args: Record<string, never>;
        Returns: {
          bucket_current: number;
          bucket_1_30: number;
          bucket_31_60: number;
          bucket_61_90: number;
          bucket_over_90: number;
        }[];
      };
      report_purchases_by_month: {
        Args: Record<string, never>;
        Returns: { month: string; order_count: number; total: number }[];
      };
      report_top_products: {
        Args: { p_days?: number };
        Returns: {
          product_id: string;
          product_code: string;
          product_name: string;
          out_quantity: number;
          movement_count: number;
        }[];
      };
      audit_trail: {
        Args: { p_table: string; p_record_id: string };
        Returns: {
          id: number;
          operation: string;
          changed_fields: string[] | null;
          old_data: unknown;
          new_data: unknown;
          performed_by: string | null;
          performed_at: string;
        }[];
      };
      get_parameter: {
        Args: { p_key: string; p_default?: string };
        Returns: string | null;
      };
      set_parameter: {
        Args: { p_key: string; p_value: string; p_value_type?: string; p_description?: string };
        Returns: undefined;
      };
      create_notification: {
        Args: { p_company_id: string; p_user_id: string; p_type: NotificationType; p_title: string; p_body?: string; p_link?: string };
        Returns: string;
      };
      mark_notifications_read: {
        Args: { p_notification_id?: string };
        Returns: undefined;
      };
      next_document_number: {
        Args: { p_company_id: string; p_doc_type: string; p_prefix: string };
        Returns: string;
      };
    };
    Enums: Record<string, never>;
  };
}
