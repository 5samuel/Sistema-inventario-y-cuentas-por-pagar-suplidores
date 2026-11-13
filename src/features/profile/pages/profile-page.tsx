import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { KeyRound } from 'lucide-react';
import { PageHeader } from '@/components/shared/page-header';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Avatar } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { FormField } from '@/components/forms/form-field';
import { useSession, useUpdatePassword } from '@/features/auth/hooks';
import { changePasswordSchema, type ChangePasswordInput } from '@/features/auth/schemas';

export function ProfilePage() {
  const session = useSession();
  const update = useUpdatePassword();

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<ChangePasswordInput>({
    resolver: zodResolver(changePasswordSchema),
    defaultValues: { password: '', confirmPassword: '' },
  });

  if (!session) return null;

  const onSubmit = (values: ChangePasswordInput) => {
    update.mutate(values.password, { onSuccess: () => reset() });
  };

  return (
    <>
      <PageHeader
        title="Mi perfil"
        breadcrumbs={[{ label: 'Inicio', to: '/' }, { label: 'Mi perfil' }]}
      />

      <div className="grid gap-6 lg:grid-cols-3">
        <Card className="lg:col-span-1">
          <CardContent className="flex flex-col items-center gap-3 p-6 text-center">
            <Avatar
              name={session.profile.fullName}
              src={session.profile.avatarUrl}
              className="size-20 text-2xl"
            />
            <div>
              <p className="font-display text-lg font-semibold">
                {session.profile.fullName}
              </p>
              <p className="text-sm text-muted-foreground">
                {session.profile.email}
              </p>
            </div>
            <div className="flex flex-wrap justify-center gap-1.5">
              {session.roles.length > 0 ? (
                session.roles.map((r) => (
                  <Badge key={r} variant="default">
                    {r}
                  </Badge>
                ))
              ) : (
                <Badge variant="neutral">Sin rol asignado</Badge>
              )}
            </div>
          </CardContent>
        </Card>

        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle>Cambiar contraseña</CardTitle>
            <CardDescription>
              Usa una contraseña única que no utilices en otros sistemas.
            </CardDescription>
          </CardHeader>
          <CardContent>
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
              <Button type="submit" loading={update.isPending}>
                <KeyRound />
                Actualizar contraseña
              </Button>
            </form>
          </CardContent>
        </Card>
      </div>
    </>
  );
}
