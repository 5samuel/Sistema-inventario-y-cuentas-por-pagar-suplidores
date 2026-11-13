import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Link } from 'react-router-dom';
import { ArrowLeft, Send } from 'lucide-react';
import { forgotPasswordSchema, type ForgotPasswordInput } from '../schemas';
import { useRequestPasswordReset } from '../hooks';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { FormField } from '@/components/forms/form-field';
import { AuthLayout } from './auth-layout';

export function ForgotPasswordPage() {
  const request = useRequestPasswordReset();
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<ForgotPasswordInput>({
    resolver: zodResolver(forgotPasswordSchema),
    defaultValues: { email: '' },
  });

  return (
    <AuthLayout
      title="Recuperar contraseña"
      subtitle="Te enviaremos un enlace para restablecer tu contraseña."
    >
      <form
        onSubmit={handleSubmit((v) => request.mutate(v.email))}
        className="space-y-4"
        noValidate
      >
        <FormField label="Correo" htmlFor="email" error={errors.email?.message} required>
          <Input
            id="email"
            type="email"
            autoComplete="email"
            placeholder="usuario@empresa.com"
            aria-invalid={!!errors.email}
            {...register('email')}
          />
        </FormField>
        <Button type="submit" className="w-full" loading={request.isPending}>
          <Send />
          Enviar enlace
        </Button>
        <Link
          to="/login"
          className="flex items-center justify-center gap-1.5 text-sm font-medium text-muted-foreground hover:text-foreground"
        >
          <ArrowLeft className="size-4" />
          Volver a iniciar sesión
        </Link>
      </form>
    </AuthLayout>
  );
}
