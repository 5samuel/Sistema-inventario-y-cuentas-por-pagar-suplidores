import { Badge, type BadgeProps } from '@/components/ui/badge';

type Tone = BadgeProps['variant'];

/** Mapa central de estado → variante de badge, reutilizable por módulo. */
const STATUS_TONE: Record<string, Tone> = {
  active: 'success',
  inactive: 'neutral',
  blocked: 'destructive',
  suspended: 'warning',
};

const STATUS_LABEL: Record<string, string> = {
  active: 'Activo',
  inactive: 'Inactivo',
  blocked: 'Bloqueado',
  suspended: 'Suspendido',
};

export function StatusBadge({ status }: { status: string }) {
  return (
    <Badge variant={STATUS_TONE[status] ?? 'neutral'}>
      {STATUS_LABEL[status] ?? status}
    </Badge>
  );
}
