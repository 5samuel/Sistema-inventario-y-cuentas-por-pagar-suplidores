import { ShieldCheck, Lock } from 'lucide-react';
import { PageHeader } from '@/components/shared/page-header';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import { EmptyState } from '@/components/shared/empty-state';
import { useRoles } from '../hooks';

export function RolesPage() {
  const { data: roles, isLoading, isError, error } = useRoles();

  return (
    <>
      <PageHeader
        title="Roles y permisos"
        description="Perfiles de acceso configurables del sistema."
        breadcrumbs={[
          { label: 'Inicio', to: '/' },
          { label: 'Seguridad' },
          { label: 'Roles y permisos' },
        ]}
      />

      {isLoading ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 6 }).map((_, i) => (
            <Skeleton key={i} className="h-32" />
          ))}
        </div>
      ) : isError ? (
        <Card>
          <EmptyState
            icon={ShieldCheck}
            title="No se pudieron cargar los roles"
            description={(error as Error)?.message}
          />
        </Card>
      ) : !roles || roles.length === 0 ? (
        <Card>
          <EmptyState icon={ShieldCheck} title="Aún no hay roles definidos" />
        </Card>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {roles.map((role) => (
            <Card key={role.id}>
              <CardHeader>
                <div className="flex items-start justify-between gap-2">
                  <CardTitle className="flex items-center gap-2">
                    {role.name}
                  </CardTitle>
                  {role.isSystem && (
                    <Badge variant="neutral" className="gap-1">
                      <Lock className="size-3" />
                      Sistema
                    </Badge>
                  )}
                </div>
                <CardDescription>
                  {role.description ?? 'Sin descripción.'}
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="flex items-center gap-2 text-sm text-muted-foreground">
                  <ShieldCheck className="size-4 text-primary" aria-hidden />
                  {role.permissionCount}{' '}
                  {role.permissionCount === 1 ? 'permiso' : 'permisos'}
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </>
  );
}
