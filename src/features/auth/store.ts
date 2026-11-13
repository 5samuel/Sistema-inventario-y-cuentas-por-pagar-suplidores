import { create } from 'zustand';
import type { SessionContext } from './types';

type AuthStatus = 'loading' | 'authenticated' | 'unauthenticated';

interface AuthState {
  status: AuthStatus;
  session: SessionContext | null;
  setSession: (session: SessionContext | null) => void;
  setLoading: () => void;
  clear: () => void;
}

/**
 * Estado global de sesión. Es de los pocos estados verdaderamente
 * globales que justifican Zustand (el resto vive en el servidor vía
 * TanStack Query). No persiste manualmente el token: eso lo maneja
 * Supabase de forma segura.
 */
export const useAuthStore = create<AuthState>((set) => ({
  status: 'loading',
  session: null,
  setSession: (session) =>
    set({
      session,
      status: session ? 'authenticated' : 'unauthenticated',
    }),
  setLoading: () => set({ status: 'loading' }),
  clear: () => set({ session: null, status: 'unauthenticated' }),
}));
