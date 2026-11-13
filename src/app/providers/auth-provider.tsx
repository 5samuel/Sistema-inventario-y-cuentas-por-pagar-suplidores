import { useEffect } from 'react';
import { supabase } from '@/lib/supabase';
import { authService } from '@/features/auth/service';
import { useAuthStore } from '@/features/auth/store';
import { Spinner } from '@/components/ui/spinner';

/**
 * Inicializa la sesión al arrancar y se suscribe a los cambios de
 * autenticación de Supabase (login, logout, refresh de token). Mientras
 * resuelve la sesión inicial muestra una pantalla de carga a pantalla
 * completa para evitar parpadeos entre rutas públicas y privadas.
 */
export function AuthProvider({ children }: { children: React.ReactNode }) {
  const status = useAuthStore((s) => s.status);
  const setSession = useAuthStore((s) => s.setSession);
  const setLoading = useAuthStore((s) => s.setLoading);

  useEffect(() => {
    let active = true;

    async function bootstrap() {
      try {
        const context = await authService.loadSessionContext();
        if (active) setSession(context);
      } catch {
        if (active) setSession(null);
      }
    }

    void bootstrap();

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event) => {
      if (event === 'SIGNED_OUT') {
        setSession(null);
        return;
      }
      if (event === 'SIGNED_IN' || event === 'TOKEN_REFRESHED') {
        setLoading();
        void bootstrap();
      }
    });

    return () => {
      active = false;
      subscription.unsubscribe();
    };
  }, [setSession, setLoading]);

  if (status === 'loading') {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background">
        <div className="flex flex-col items-center gap-3">
          <Spinner className="size-7" />
          <p className="text-sm text-muted-foreground">Cargando sesión…</p>
        </div>
      </div>
    );
  }

  return <>{children}</>;
}
