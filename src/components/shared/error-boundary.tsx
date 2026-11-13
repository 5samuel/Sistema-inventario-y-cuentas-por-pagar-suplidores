import { Component, type ReactNode } from 'react';
import { AlertTriangle, RotateCcw } from 'lucide-react';
import { Button } from '@/components/ui/button';

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
  error: Error | null;
}

/**
 * Límite de error de nivel de aplicación. Evita la pantalla en blanco si un
 * componente lanza durante el render: muestra un mensaje recuperable y permite
 * recargar. En producción, aquí se reportaría el error a Sentry (VITE_SENTRY_DSN).
 */
export class ErrorBoundary extends Component<Props, State> {
  constructor(props: Props) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error: Error): State {
    return { hasError: true, error };
  }

  componentDidCatch(error: Error, info: { componentStack: string }) {
    // Punto de integración con el servicio de monitoreo (Sentry, etc.).
    console.error('ErrorBoundary capturó un error:', error, info.componentStack);
  }

  handleReset = () => {
    this.setState({ hasError: false, error: null });
    window.location.assign('/');
  };

  render() {
    if (this.state.hasError) {
      return (
        <div className="grid min-h-screen place-items-center bg-muted/30 p-6">
          <div className="w-full max-w-md rounded-xl border border-border bg-card p-8 text-center shadow-sm">
            <span className="mx-auto grid size-14 place-items-center rounded-full bg-destructive/10 text-destructive">
              <AlertTriangle className="size-7" />
            </span>
            <h1 className="mt-5 text-lg font-semibold">Algo salió mal</h1>
            <p className="mt-2 text-sm text-muted-foreground">
              Ocurrió un error inesperado en la aplicación. Puedes volver al inicio e
              intentar de nuevo. Si el problema persiste, contacta al administrador.
            </p>
            <Button className="mt-6" onClick={this.handleReset}>
              <RotateCcw />
              Volver al inicio
            </Button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
