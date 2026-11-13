import { useState, useRef, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Bell, Info, AlertTriangle, CheckCircle2, XCircle, Check } from 'lucide-react';
import { formatDistanceToNow } from 'date-fns';
import { es } from 'date-fns/locale';
import { useNotifications, useMarkAllRead, useMarkRead } from './hooks';
import { cn } from '@/lib/utils';
import type { NotificationType } from '@/types/database';

const TYPE_ICON: Record<NotificationType, { icon: typeof Info; className: string }> = {
  info: { icon: Info, className: 'text-primary' },
  warning: { icon: AlertTriangle, className: 'text-warning' },
  success: { icon: CheckCircle2, className: 'text-success' },
  error: { icon: XCircle, className: 'text-destructive' },
};

export function NotificationBell() {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const { data: notifications } = useNotifications();
  const markAllRead = useMarkAllRead();
  const markRead = useMarkRead();

  const unread = (notifications ?? []).filter((n) => !n.readAt).length;

  useEffect(() => {
    function onClick(e: MouseEvent) {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    }
    document.addEventListener('mousedown', onClick);
    return () => document.removeEventListener('mousedown', onClick);
  }, []);

  return (
    <div className="relative" ref={ref}>
      <button
        onClick={() => setOpen((v) => !v)}
        className="relative grid size-9 place-items-center rounded-md text-muted-foreground hover:bg-muted hover:text-foreground"
        aria-label="Notificaciones"
      >
        <Bell className="size-5" />
        {unread > 0 && (
          <span className="absolute -right-0.5 -top-0.5 grid min-w-4 place-items-center rounded-full bg-destructive px-1 text-[10px] font-semibold text-destructive-foreground">
            {unread > 9 ? '9+' : unread}
          </span>
        )}
      </button>

      {open && (
        <div className="absolute right-0 z-50 mt-2 w-80 overflow-hidden rounded-lg border border-border bg-card shadow-lg">
          <div className="flex items-center justify-between border-b border-border px-4 py-3">
            <span className="text-sm font-medium">Notificaciones</span>
            {unread > 0 && (
              <button
                onClick={() => markAllRead.mutate()}
                className="flex items-center gap-1 text-xs text-primary hover:underline"
              >
                <Check className="size-3" />
                Marcar todas leídas
              </button>
            )}
          </div>

          <div className="max-h-96 overflow-y-auto">
            {!notifications || notifications.length === 0 ? (
              <p className="px-4 py-8 text-center text-sm text-muted-foreground">
                No tienes notificaciones.
              </p>
            ) : (
              notifications.map((n) => {
                const meta = TYPE_ICON[n.type];
                const content = (
                  <div
                    className={cn(
                      'flex gap-3 px-4 py-3 hover:bg-muted/50',
                      !n.readAt && 'bg-primary/5',
                    )}
                    onClick={() => !n.readAt && markRead.mutate(n.id)}
                  >
                    <meta.icon className={cn('mt-0.5 size-4 shrink-0', meta.className)} />
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-medium">{n.title}</p>
                      {n.body && <p className="text-xs text-muted-foreground">{n.body}</p>}
                      <p className="mt-1 text-[10px] text-muted-foreground">
                        {formatDistanceToNow(new Date(n.createdAt), { addSuffix: true, locale: es })}
                      </p>
                    </div>
                    {!n.readAt && <span className="mt-1 size-2 shrink-0 rounded-full bg-primary" />}
                  </div>
                );
                return n.link ? (
                  <Link key={n.id} to={n.link} onClick={() => setOpen(false)} className="block">
                    {content}
                  </Link>
                ) : (
                  <div key={n.id}>{content}</div>
                );
              })
            )}
          </div>
        </div>
      )}
    </div>
  );
}
