import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { attachmentsService, type Attachment } from './attachments-service';
import { useCompanyId } from '@/hooks/use-company-id';
import { toUserMessage } from '@/lib/errors';

export function useAttachments(receiptId: string | null) {
  return useQuery({
    queryKey: ['attachments', receiptId],
    queryFn: () => attachmentsService.list(receiptId!),
    enabled: !!receiptId,
  });
}

export function useUploadAttachment(receiptId: string) {
  const qc = useQueryClient();
  const companyId = useCompanyId();
  return useMutation({
    mutationFn: (file: File) => attachmentsService.upload(receiptId, companyId, file),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['attachments', receiptId] });
      toast.success('Archivo adjuntado.');
    },
    onError: (e) => toast.error(toUserMessage(e)),
  });
}

export function useRemoveAttachment(receiptId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (attachment: Attachment) => attachmentsService.remove(attachment),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['attachments', receiptId] });
      toast.success('Adjunto eliminado.');
    },
    onError: (e) => toast.error(toUserMessage(e)),
  });
}
