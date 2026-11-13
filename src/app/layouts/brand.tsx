import { Link } from 'react-router-dom';
import { cn } from '@/lib/utils';

/** Marca del sistema. Logo configurable en fases posteriores (settings). */
export function Brand({ collapsed }: { collapsed: boolean }) {
  return (
    <Link
      to="/"
      className="flex h-16 items-center gap-2.5 px-4 text-sidebar-foreground"
    >
      <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-sidebar-accent">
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
      {!collapsed && (
        <span className={cn('font-display text-lg font-semibold tracking-tight')}>
          Motechico<span className="text-sidebar-accent">Farms</span>
        </span>
      )}
    </Link>
  );
}
