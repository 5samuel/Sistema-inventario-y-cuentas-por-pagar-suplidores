import { NavLink } from 'react-router-dom';
import { navigation } from '@/config/navigation';
import { usePermissions } from '@/features/auth/permissions';
import { cn } from '@/lib/utils';

interface SidebarProps {
  collapsed: boolean;
  onNavigate?: () => void;
}

/**
 * Menú lateral de navegación. Filtra grupos e ítems según los permisos
 * del usuario. En modo colapsado muestra solo los iconos.
 */
export function Sidebar({ collapsed, onNavigate }: SidebarProps) {
  const { canAny } = usePermissions();

  const visibleGroups = navigation
    .map((group) => ({
      ...group,
      items: group.items.filter(
        (item) => !item.anyOf || canAny(item.anyOf),
      ),
    }))
    .filter((group) => group.items.length > 0);

  return (
    <nav
      aria-label="Navegación principal"
      className="flex h-full flex-col gap-6 overflow-y-auto px-3 py-4"
    >
      {visibleGroups.map((group) => (
        <div key={group.label}>
          {!collapsed && (
            <p className="mb-1.5 px-3 text-[11px] font-semibold uppercase tracking-wider text-sidebar-foreground/50">
              {group.label}
            </p>
          )}
          <ul className="space-y-0.5">
            {group.items.map((item) => {
              const Icon = item.icon ?? group.icon;
              return (
                <li key={item.to}>
                  <NavLink
                    to={item.to}
                    end={item.to === '/'}
                    onClick={onNavigate}
                    title={collapsed ? item.label : undefined}
                    className={({ isActive }) =>
                      cn(
                        'flex items-center gap-3 rounded-md px-3 py-2 text-sm font-medium transition-colors',
                        'text-sidebar-foreground/80 hover:bg-sidebar-accent/20 hover:text-sidebar-foreground',
                        isActive &&
                          'bg-sidebar-accent text-white hover:bg-sidebar-accent hover:text-white',
                        collapsed && 'justify-center px-0',
                      )
                    }
                  >
                    <Icon className="size-[18px] shrink-0" aria-hidden />
                    {!collapsed && <span className="truncate">{item.label}</span>}
                  </NavLink>
                </li>
              );
            })}
          </ul>
        </div>
      ))}
    </nav>
  );
}
