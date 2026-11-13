import { useRef, useState } from 'react';
import { Paperclip, Upload, Trash2, FileText, Loader2, ExternalLink } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { useAttachments, useUploadAttachment, useRemoveAttachment } from './attachments-hooks';
import { attachmentsService, type Attachment } from './attachments-service';
import { toUserMessage } from '@/lib/errors';

interface AttachmentsPanelProps {
  receiptId: string;
  canManage: boolean;
}

const MAX_SIZE_MB = 10;

/**
 * Panel de adjuntos de una recepción: subir, listar, ver (URL firmada) y
 * eliminar archivos almacenados en Supabase Storage.
 */
export function AttachmentsPanel({ receiptId, canManage }: AttachmentsPanelProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const { data: attachments, isLoading } = useAttachments(receiptId);
  const upload = useUploadAttachment(receiptId);
  const remove = useRemoveAttachment(receiptId);
  const [openingId, setOpeningId] = useState<string | null>(null);

  const handleFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > MAX_SIZE_MB * 1024 * 1024) {
      toast.error(`El archivo supera el límite de ${MAX_SIZE_MB} MB.`);
      return;
    }
    upload.mutate(file);
    if (inputRef.current) inputRef.current.value = '';
  };

  const openAttachment = async (att: Attachment) => {
    setOpeningId(att.id);
    try {
      const url = await attachmentsService.getSignedUrl(att.storagePath);
      window.open(url, '_blank', 'noopener,noreferrer');
    } catch (e) {
      toast.error(toUserMessage(e));
    } finally {
      setOpeningId(null);
    }
  };

  return (
    <div className="rounded-md border border-border">
      <div className="flex items-center justify-between border-b border-border px-4 py-3">
        <span className="flex items-center gap-2 text-sm font-medium">
          <Paperclip className="size-4" />
          Adjuntos
        </span>
        {canManage && (
          <>
            <input
              ref={inputRef}
              type="file"
              className="hidden"
              onChange={handleFile}
              accept=".pdf,.jpg,.jpeg,.png,.webp,.xlsx,.docx"
            />
            <Button
              variant="outline"
              size="sm"
              onClick={() => inputRef.current?.click()}
              disabled={upload.isPending}
            >
              {upload.isPending ? <Loader2 className="size-4 animate-spin" /> : <Upload className="size-4" />}
              Subir
            </Button>
          </>
        )}
      </div>

      {isLoading ? (
        <p className="px-4 py-6 text-center text-sm text-muted-foreground">Cargando…</p>
      ) : !attachments || attachments.length === 0 ? (
        <p className="px-4 py-6 text-center text-sm text-muted-foreground">
          Sin archivos adjuntos.
        </p>
      ) : (
        <ul className="divide-y divide-border">
          {attachments.map((att) => (
            <li key={att.id} className="flex items-center justify-between px-4 py-2.5">
              <button
                onClick={() => openAttachment(att)}
                className="flex min-w-0 items-center gap-2 text-sm hover:text-primary"
                disabled={openingId === att.id}
              >
                {openingId === att.id ? (
                  <Loader2 className="size-4 shrink-0 animate-spin" />
                ) : (
                  <FileText className="size-4 shrink-0 text-muted-foreground" />
                )}
                <span className="truncate">{att.fileName ?? 'archivo'}</span>
                <ExternalLink className="size-3 shrink-0 text-muted-foreground" />
              </button>
              {canManage && (
                <button
                  onClick={() => remove.mutate(att)}
                  className="text-destructive hover:text-destructive/80"
                  aria-label="Eliminar adjunto"
                  disabled={remove.isPending}
                >
                  <Trash2 className="size-4" />
                </button>
              )}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
