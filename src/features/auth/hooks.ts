import { useMutation } from '@tanstack/react-query';
import { toast } from 'sonner';
import { authService } from './service';
import { useAuthStore } from './store';
import type { LoginInput } from './schemas';

export function useSession() {
  return useAuthStore((s) => s.session);
}

export function useLogin() {
  return useMutation({
    mutationFn: (input: LoginInput) => authService.signIn(input),
    onError: (error: Error) => {
      const message =
        error.message === 'Invalid login credentials'
          ? 'Correo o contraseña incorrectos.'
          : error.message;
      toast.error(message);
    },
  });
}

export function useLogout() {
  const clear = useAuthStore((s) => s.clear);
  return useMutation({
    mutationFn: () => authService.signOut(),
    onSuccess: () => {
      clear();
      toast.success('Sesión cerrada.');
    },
    onError: (error: Error) => toast.error(error.message),
  });
}

export function useRequestPasswordReset() {
  return useMutation({
    mutationFn: (email: string) => authService.requestPasswordReset(email),
    onSuccess: () =>
      toast.success(
        'Si el correo existe, recibirás instrucciones para restablecer tu contraseña.',
      ),
    onError: (error: Error) => toast.error(error.message),
  });
}

export function useUpdatePassword() {
  return useMutation({
    mutationFn: (password: string) => authService.updatePassword(password),
    onSuccess: () => toast.success('Contraseña actualizada.'),
    onError: (error: Error) => toast.error(error.message),
  });
}
