import { Link } from 'react-router-dom';
import { ShieldAlert } from 'lucide-react';
import { Button } from '@/components/ui/button';

export function NoAccessPage() {
  return (
    <div className="flex min-h-[60vh] flex-col items-center justify-center gap-4 text-center">
      <span className="flex size-14 items-center justify-center rounded-full bg-destructive/10">
        <ShieldAlert className="size-7 text-destructive" aria-hidden />
      </span>
      <div>
        <h1 className="font-display text-2xl font-semibold">Sin acceso</h1>
        <p className="mt-1 max-w-md text-sm text-muted-foreground">
          Tu perfil no tiene permiso para ver esta sección. Si crees que es un
          error, contacta al administrador del sistema.
        </p>
      </div>
      <Button asChild variant="outline">
        <Link to="/">Volver al inicio</Link>
      </Button>
    </div>
  );
}
