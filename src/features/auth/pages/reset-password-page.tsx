import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useNavigate } from 'react-router-dom';
import { KeyRound } from 'lucide-react';
import { changePasswordSchema, type ChangePasswordInput } from '../schemas';
import { useUpdatePassword } from '../hooks';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { FormField } from '@/components/forms/form-field';
import { AuthLayout } from './auth-layout';

/**
 * Pantalla a la que llega el usuario desde el enlace de recuperación.
 * Supabase ya deja una sesión temporal activa vía detectSessionInUrl,
 * por lo que updateUser aplica la nueva contraseña.
 */
export function ResetPasswordPage() {
  const update = useUpdatePassword();
  const navigate = useNavigate();
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<ChangePasswordInput>({
    resolver: zodResolver(changePasswordSchema),
    defaultValues: { password: '', confirmPassword: '' },
  });

  const onSubmit = (values: ChangePasswordInput) => {
    update.mutate(values.password, {
      onSuccess: () => navigate('/', { replace: true }),
    });
  };

  return (
    <AuthLayout
      title="Nueva contraseña"
      subtitle="Define una contraseña segura para tu cuenta."
    >
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
        <FormField
          label="Nueva contraseña"
          htmlFor="password"
          error={errors.password?.message}
          required
          hint="Mínimo 8 caracteres, con mayúscula, minúscula y número."
        >
          <Input
            id="password"
            type="password"
            autoComplete="new-password"
            aria-invalid={!!errors.password}
            {...register('password')}
          />
        </FormField>
        <FormField
          label="Confirmar contraseña"
          htmlFor="confirmPassword"
          error={errors.confirmPassword?.message}
          required
        >
          <Input
            id="confirmPassword"
            type="password"
            autoComplete="new-password"
            aria-invalid={!!errors.confirmPassword}
            {...register('confirmPassword')}
          />
        </FormField>
        <Button type="submit" className="w-full" loading={update.isPending}>
          <KeyRound />
          Guardar contraseña
        </Button>
      </form>
    </AuthLayout>
  );
}
