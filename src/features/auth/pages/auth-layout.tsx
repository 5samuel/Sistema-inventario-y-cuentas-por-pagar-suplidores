interface AuthLayoutProps {
  title: string;
  subtitle: string;
  children: React.ReactNode;
}

/**
 * Layout de las pantallas públicas de autenticación. Panel de marca a la
 * izquierda (azul oscuro) y formulario a la derecha sobre fondo claro.
 */
export function AuthLayout({ title, subtitle, children }: AuthLayoutProps) {
  return (
    <div className="grid min-h-screen lg:grid-cols-2">
      {/* Panel de marca */}
      <div className="relative hidden flex-col justify-between overflow-hidden bg-sidebar p-10 text-sidebar-foreground lg:flex">
        <div className="flex items-center gap-2.5">
          <span className="flex size-9 items-center justify-center rounded-lg bg-sidebar-accent">
            <svg viewBox="0 0 32 32" className="size-5" aria-hidden>
              <path
                d="M8 22V10l8 6 8-6v12"
                fill="none"
                stroke="white"
                strokeWidth="2.5"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          </span>
          <span className="font-display text-xl font-semibold">
            Motechico<span className="text-sidebar-accent">Farms</span>
          </span>
        </div>
        <div className="max-w-md">
          <h2 className="font-display text-3xl font-semibold leading-tight">
            Gestión de almacenes, compras e inventario en un solo lugar.
          </h2>
          <p className="mt-3 text-sidebar-foreground/70">
            Control de recepción, transferencias, despacho por conduce y
            cuentas por pagar con trazabilidad completa.
          </p>
        </div>
        <p className="text-xs text-sidebar-foreground/50">
          © {new Date().getFullYear()} MotechicoFarms
        </p>
        {/* Acento gráfico */}
        <div
          className="pointer-events-none absolute -right-24 -top-24 size-72 rounded-full bg-sidebar-accent/20 blur-2xl"
          aria-hidden
        />
      </div>

      {/* Formulario */}
      <div className="flex items-center justify-center p-6">
        <div className="w-full max-w-sm">
          <div className="mb-8 lg:hidden">
            <span className="font-display text-2xl font-semibold text-foreground">
              Motechico<span className="text-primary">Farms</span>
            </span>
          </div>
          <h1 className="font-display text-2xl font-semibold tracking-tight">
            {title}
          </h1>
          <p className="mb-6 mt-1.5 text-sm text-muted-foreground">{subtitle}</p>
          {children}
        </div>
      </div>
    </div>
  );
}
