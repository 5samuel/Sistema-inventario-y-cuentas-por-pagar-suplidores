import { Construction } from 'lucide-react';
import { PageHeader, type Crumb } from './page-header';
import { Card, CardContent } from '@/components/ui/card';

interface ModulePlaceholderProps {
  title: string;
  phase: string;
  breadcrumbs?: Crumb[];
}

/**
 * Marcador de módulo aún no implementado. NO es código muerto ni un TODO
 * silencioso: comunica explícitamente en qué fase se entrega la pantalla,
 * de modo que la navegación funcione end-to-end desde la Fase 1.
 */
export function ModulePlaceholder({
  title,
  phase,
  breadcrumbs,
}: ModulePlaceholderProps) {
  return (
    <>
      <PageHeader title={title} breadcrumbs={breadcrumbs} />
      <Card>
        <CardContent className="flex flex-col items-center justify-center gap-3 py-16 text-center">
          <span className="flex size-12 items-center justify-center rounded-full bg-warning/15">
            <Construction className="size-6 text-warning-foreground" aria-hidden />
          </span>
          <div>
            <p className="font-medium">Módulo en construcción</p>
            <p className="mt-1 max-w-md text-sm text-muted-foreground">
              Esta pantalla se entrega en la {phase}. La navegación, los
              permisos y las rutas ya están conectados.
            </p>
          </div>
        </CardContent>
      </Card>
    </>
  );
}
