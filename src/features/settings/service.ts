import { supabase } from '@/lib/supabase';

export interface SystemParameter {
  key: string;
  value: string | null;
  valueType: string;
  description: string | null;
}

interface Row {
  key: string;
  value: string | null;
  value_type: string;
  description: string | null;
}

// Parámetros conocidos del sistema con su metadata para la UI.
export const KNOWN_PARAMETERS: {
  key: string;
  label: string;
  type: 'string' | 'number' | 'boolean';
  description: string;
  default: string;
}[] = [
  { key: 'default_tax_rate', label: 'ITBIS por defecto (%)', type: 'number', description: 'Tasa de impuesto sugerida en órdenes y facturas.', default: '18' },
  { key: 'base_currency', label: 'Moneda base', type: 'string', description: 'Código de moneda principal (ej. DOP, USD).', default: 'DOP' },
  { key: 'po_approval_threshold', label: 'Umbral de aprobación de OC', type: 'number', description: 'Monto sobre el cual una orden de compra requiere aprobación adicional.', default: '0' },
  { key: 'low_stock_alerts', label: 'Alertas de stock bajo', type: 'boolean', description: 'Generar notificaciones cuando un producto cae bajo su mínimo.', default: 'true' },
  { key: 'invoice_due_days', label: 'Días de vencimiento de factura', type: 'number', description: 'Plazo por defecto para el vencimiento de facturas de suplidores.', default: '30' },
];

export const settingsService = {
  async getAll(): Promise<Record<string, SystemParameter>> {
    const { data, error } = await supabase
      .from('system_parameters')
      .select('key, value, value_type, description')
      .returns<Row[]>();
    if (error) throw error;
    const map: Record<string, SystemParameter> = {};
    for (const r of data ?? []) {
      map[r.key] = { key: r.key, value: r.value, valueType: r.value_type, description: r.description };
    }
    return map;
  },

  async set(key: string, value: string, valueType: string, description?: string): Promise<void> {
    const { error } = await supabase.rpc('set_parameter', {
      p_key: key,
      p_value: value,
      p_value_type: valueType,
      p_description: description ?? undefined,
    });
    if (error) throw error;
  },
};
