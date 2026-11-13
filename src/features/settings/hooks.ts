import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { settingsService } from './service';
import { toUserMessage } from '@/lib/errors';

export function useParameters() {
  return useQuery({ queryKey: ['settings', 'parameters'], queryFn: () => settingsService.getAll() });
}

export function useSetParameter() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ key, value, valueType, description }: { key: string; value: string; valueType: string; description?: string }) =>
      settingsService.set(key, value, valueType, description),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['settings', 'parameters'] });
      toast.success('Parámetro guardado.');
    },
    onError: (e) => toast.error(toUserMessage(e)),
  });
}
