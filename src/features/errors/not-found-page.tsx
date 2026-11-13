import { Link } from 'react-router-dom';
import { Compass } from 'lucide-react';
import { Button } from '@/components/ui/button';

export function NotFoundPage() {
  return (
    <div className="flex min-h-[60vh] flex-col items-center justify-center gap-4 text-center">
      <span className="flex size-14 items-center justify-center rounded-full bg-primary/10">
        <Compass className="size-7 text-primary" aria-hidden />
      </span>
      <div>
        <h1 className="font-display text-3xl font-semibold">Página no encontrada</h1>
        <p className="mt-1 max-w-md text-sm text-muted-foreground">
          La ruta que buscas no existe o fue movida.
        </p>
      </div>
      <Button asChild>
        <Link to="/">Ir al dashboard</Link>
      </Button>
    </div>
  );
}
