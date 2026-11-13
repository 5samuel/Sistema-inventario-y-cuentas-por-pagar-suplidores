import { Navigate, Outlet } from 'react-router-dom';
import { useAuthStore } from '@/features/auth/store';

/** Rutas públicas (login, recuperación): si ya hay sesión, va al dashboard. */
export function GuestGuard() {
  const status = useAuthStore((s) => s.status);
  if (status === 'authenticated') return <Navigate to="/" replace />;
  return <Outlet />;
}
