import { useRef, useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { ChevronsUpDown, LogOut, UserCog } from 'lucide-react';
import { Avatar } from '@/components/ui/avatar';
import { useSession, useLogout } from '@/features/auth/hooks';
import { cn } from '@/lib/utils';

/** Menú de usuario con perfil y cierre de sesión. */
export function UserMenu() {
  const session = useSession();
  const logout = useLogout();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function onClickOutside(e: MouseEvent) {
      if (ref.current && !ref.current.contains(e.target as Node)) {
        setOpen(false);
      }
    }
    document.addEventListener('mousedown', onClickOutside);
    return () => document.removeEventListener('mousedown', onClickOutside);
  }, []);

  if (!session) return null;

  return (
    <div className="relative" ref={ref}>
      <button
        onClick={() => setOpen((v) => !v)}
        className="flex items-center gap-2 rounded-md p-1 pr-2 transition-colors hover:bg-muted"
        aria-haspopup="menu"
        aria-expanded={open}
      >
        <Avatar name={session.profile.fullName} src={session.profile.avatarUrl} />
        <div className="hidden text-left sm:block">
          <p className="text-sm font-medium leading-tight">
            {session.profile.fullName}
          </p>
          <p className="text-xs leading-tight text-muted-foreground">
            {session.roles[0] ?? 'Sin rol'}
          </p>
        </div>
        <ChevronsUpDown className="size-4 text-muted-foreground" aria-hidden />
      </button>

      {open && (
        <div
          role="menu"
          className={cn(
            'absolute right-0 top-full z-50 mt-1 w-56 overflow-hidden rounded-md border border-border bg-popover shadow-lg',
          )}
        >
          <div className="border-b border-border px-3 py-2">
            <p className="truncate text-sm font-medium">
              {session.profile.fullName}
            </p>
            <p className="truncate text-xs text-muted-foreground">
              {session.profile.email}
            </p>
          </div>
          <button
            role="menuitem"
            onClick={() => {
              setOpen(false);
              navigate('/perfil');
            }}
            className="flex w-full items-center gap-2 px-3 py-2 text-sm hover:bg-muted"
          >
            <UserCog className="size-4" aria-hidden />
            Mi perfil
          </button>
          <button
            role="menuitem"
            onClick={() => logout.mutate()}
            className="flex w-full items-center gap-2 px-3 py-2 text-sm text-destructive hover:bg-destructive/5"
          >
            <LogOut className="size-4" aria-hidden />
            Cerrar sesión
          </button>
        </div>
      )}
    </div>
  );
}
