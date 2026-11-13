import { supabase } from '@/lib/supabase';

export interface Attachment {
  id: string;
  storagePath: string;
  fileName: string | null;
  createdAt: string;
}

interface Row {
  id: string;
  storage_path: string;
  file_name: string | null;
  created_at: string;
}

const BUCKET = 'attachments';

export const attachmentsService = {
  /** Lista los adjuntos de una recepción. */
  async list(receiptId: string): Promise<Attachment[]> {
    const { data, error } = await supabase
      .from('goods_receipt_attachments')
      .select('id, storage_path, file_name, created_at')
      .eq('receipt_id', receiptId)
      .order('created_at', { ascending: false })
      .returns<Row[]>();
    if (error) throw error;
    return (data ?? []).map((r) => ({
      id: r.id,
      storagePath: r.storage_path,
      fileName: r.file_name,
      createdAt: r.created_at,
    }));
  },

  /**
   * Sube un archivo al bucket y registra su metadata. El path incluye el
   * company_id como primera carpeta para que las políticas de Storage aíslen
   * por empresa: {company_id}/goods_receipts/{receipt_id}/{timestamp}-{nombre}
   */
  async upload(receiptId: string, companyId: string, file: File): Promise<Attachment> {
    const safeName = file.name.replace(/[^\w.-]/g, '_');
    const path = `${companyId}/goods_receipts/${receiptId}/${Date.now()}-${safeName}`;

    const { error: upErr } = await supabase.storage
      .from(BUCKET)
      .upload(path, file, { cacheControl: '3600', upsert: false });
    if (upErr) throw upErr;

    const { data, error: metaErr } = await supabase
      .from('goods_receipt_attachments')
      .insert({
        company_id: companyId,
        receipt_id: receiptId,
        storage_path: path,
        file_name: file.name,
      })
      .select('id, storage_path, file_name, created_at')
      .single<Row>();
    if (metaErr) {
      // Si falla el registro de metadata, limpia el archivo huérfano.
      await supabase.storage.from(BUCKET).remove([path]);
      throw metaErr;
    }
    return {
      id: data.id,
      storagePath: data.storage_path,
      fileName: data.file_name,
      createdAt: data.created_at,
    };
  },

  /** Genera una URL firmada temporal para descargar/ver un adjunto privado. */
  async getSignedUrl(storagePath: string): Promise<string> {
    const { data, error } = await supabase.storage
      .from(BUCKET)
      .createSignedUrl(storagePath, 60 * 5); // 5 minutos
    if (error) throw error;
    return data.signedUrl;
  },

  /** Elimina un adjunto (archivo y metadata). */
  async remove(attachment: Attachment): Promise<void> {
    const { error: delErr } = await supabase.storage
      .from(BUCKET)
      .remove([attachment.storagePath]);
    if (delErr) throw delErr;
    const { error: metaErr } = await supabase
      .from('goods_receipt_attachments')
      .delete()
      .eq('id', attachment.id);
    if (metaErr) throw metaErr;
  },
};
