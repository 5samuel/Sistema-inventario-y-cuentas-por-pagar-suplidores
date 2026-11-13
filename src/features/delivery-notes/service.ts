import { supabase } from '@/lib/supabase';

export interface DeliveryNote {
  id: string;
  dispatchId: string;
  documentNumber: string | null;
  dispatchNumber: string | null;
  customerName: string;
  carrier: string | null;
  vehiclePlate: string | null;
  driverName: string | null;
  dispatchedAt: string;
}

interface Row {
  id: string;
  dispatch_id: string;
  document_number: string | null;
  carrier: string | null;
  vehicle_plate: string | null;
  driver_name: string | null;
  dispatched_at: string;
  dispatch_orders: { document_number: string | null; customer_name: string } | null;
}

export const deliveryNotesService = {
  async list(): Promise<DeliveryNote[]> {
    const { data, error } = await supabase
      .from('delivery_notes')
      .select('id, dispatch_id, document_number, carrier, vehicle_plate, driver_name, dispatched_at, dispatch_orders(document_number, customer_name)')
      .order('dispatched_at', { ascending: false })
      .returns<Row[]>();
    if (error) throw error;
    return (data ?? []).map((r) => ({
      id: r.id,
      dispatchId: r.dispatch_id,
      documentNumber: r.document_number,
      dispatchNumber: r.dispatch_orders?.document_number ?? null,
      customerName: r.dispatch_orders?.customer_name ?? '',
      carrier: r.carrier,
      vehiclePlate: r.vehicle_plate,
      driverName: r.driver_name,
      dispatchedAt: r.dispatched_at,
    }));
  },

  /**
   * Obtiene los datos completos necesarios para generar el PDF de un conduce:
   * cabecera, dirección del cliente, nombre de empresa y líneas despachadas.
   */
  async getConduceData(noteId: string, dispatchId: string) {
    // Cabecera del conduce con el pedido y la empresa.
    const { data: note, error: nErr } = await supabase
      .from('delivery_notes')
      .select(
        'id, document_number, company_id, dispatched_at, carrier, vehicle_plate, driver_name, dispatch_orders(document_number, customer_name, customer_address), companies(name)',
      )
      .eq('id', noteId)
      .single<{
        id: string;
        document_number: string | null;
        company_id: string;
        dispatched_at: string;
        carrier: string | null;
        vehicle_plate: string | null;
        driver_name: string | null;
        dispatch_orders: {
          document_number: string | null;
          customer_name: string;
          customer_address: string | null;
        } | null;
        companies: { name: string } | null;
      }>();
    if (nErr) throw nErr;

    // Líneas efectivamente despachadas del pedido.
    const { data: lines, error: lErr } = await supabase
      .from('dispatch_order_lines')
      .select('dispatched_qty, products(internal_code, name)')
      .eq('dispatch_id', dispatchId)
      .gt('dispatched_qty', 0)
      .returns<
        Array<{ dispatched_qty: number; products: { internal_code: string; name: string } | null }>
      >();
    if (lErr) throw lErr;

    return {
      note: {
        id: note.id,
        documentNumber: note.document_number,
        dispatchNumber: note.dispatch_orders?.document_number ?? null,
        customerName: note.dispatch_orders?.customer_name ?? '',
        carrier: note.carrier,
        vehiclePlate: note.vehicle_plate,
        driverName: note.driver_name,
        dispatchedAt: note.dispatched_at,
      },
      companyName: note.companies?.name ?? '',
      customerAddress: note.dispatch_orders?.customer_address ?? null,
      lines: (lines ?? []).map((l) => ({
        productCode: l.products?.internal_code ?? '',
        productName: l.products?.name ?? '',
        quantity: l.dispatched_qty,
      })),
    };
  },
};
