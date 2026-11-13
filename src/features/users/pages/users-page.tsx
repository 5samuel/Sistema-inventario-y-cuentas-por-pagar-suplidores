import { useState } from 'react';
import { format } from 'date-fns';
import { es } from 'date-fns/locale';
import { UserPlus, Users as UsersIcon, Pencil } from 'lucide-react';
import { toast } from 'sonner';

import { PageHeader } from '@/components/shared/page-header';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import { StatusBadge } from '@/components/shared/status-badge';
import { EmptyState } from '@/components/shared/empty-state';
import { Dialog } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select } from '@/components/ui/select';

import { usePermissions } from '@/features/auth/permissions';
import { useCreateUser, useUsers } from '../hooks';
import { usersService } from '../service';
import type { UserListItem } from '../service';

const roleOptions = [
  { value: 'compras', label: 'Compras' },
  { value: 'recepcion', label: 'Recepción de Mercancía' },
  { value: 'despacho', label: 'Despacho' },
  { value: 'cxp', label: 'Cuentas por Pagar' },
  { value: 'consulta', label: 'Consulta' },
  { value: 'admin', label: 'Administrador' },
];

/**
 * Convierte el nombre visible de un rol en su código.
 */
function getRoleCode(roleName: string): string | undefined {
  const normalizedName = roleName.trim().toLowerCase();

  const role = roleOptions.find(
    (option) =>
      option.value.toLowerCase() === normalizedName ||
      option.label.toLowerCase() === normalizedName,
  );

  return role?.value;
}

export function UsersPage() {
  const {
    data: users,
    isLoading,
    isError,
    error,
    refetch,
  } = useUsers();

  const { can, isAdmin } = usePermissions();

  const createUser = useCreateUser();

  // Estado del formulario de creación.
  const [dialogOpen, setDialogOpen] = useState(false);
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [roleCode, setRoleCode] = useState('consulta');

  // Estado del formulario para cambiar roles.
  const [roleDialogOpen, setRoleDialogOpen] = useState(false);
  const [selectedUser, setSelectedUser] =
    useState<UserListItem | null>(null);
  const [newRoleCode, setNewRoleCode] = useState('consulta');
  const [isUpdatingRole, setIsUpdatingRole] = useState(false);

  /**
   * Crear un usuario.
   */
  async function handleCreateUser(
    event: React.FormEvent<HTMLFormElement>,
  ) {
    event.preventDefault();

    if (!fullName.trim() || !email.trim() || !roleCode) {
      toast.error('Completa todos los campos.');
      return;
    }

    if (roleCode === 'admin' && !isAdmin) {
      toast.error(
        'Solo un administrador puede asignar el rol Administrador.',
      );
      return;
    }

    try {
      await createUser.mutateAsync({
        fullName,
        email,
        roleCode,
      });

      toast.success(
        'Usuario creado. Se envió una invitación al correo indicado.',
      );

      setDialogOpen(false);
      setFullName('');
      setEmail('');
      setRoleCode('consulta');
    } catch (createError) {
      toast.error(
        createError instanceof Error
          ? createError.message
          : 'No se pudo crear el usuario.',
      );
    }
  }

  /**
   * Abrir el formulario para cambiar el rol.
   * Solo un administrador puede ejecutar esta acción.
   */
  function handleOpenRoleDialog(user: UserListItem) {
    if (!isAdmin) {
      toast.error(
        'Solo un administrador puede cambiar roles.',
      );
      return;
    }

    if (user.roles.length === 0) {
      toast.error(
        'Este usuario no tiene un rol asignado. No se puede determinar su rol actual.',
      );
      return;
    }

    if (user.roles.length > 1) {
      toast.error(
        'Este usuario tiene varios roles. Revisa su configuración antes de modificarlo.',
      );
      return;
    }

    const currentRoleCode = getRoleCode(user.roles[0]);

    if (!currentRoleCode) {
      toast.error(
        `No se pudo reconocer el rol actual: ${user.roles[0]}.`,
      );
      return;
    }

    setSelectedUser(user);
    setNewRoleCode(currentRoleCode);
    setRoleDialogOpen(true);
  }

  /**
   * Guardar el nuevo rol.
   */
  async function handleUpdateRole(
    event: React.FormEvent<HTMLFormElement>,
  ) {
    event.preventDefault();

    if (!isAdmin) {
      toast.error(
        'Solo un administrador puede cambiar roles.',
      );
      return;
    }

    if (!selectedUser) {
      toast.error('Selecciona un usuario.');
      return;
    }

    if (!newRoleCode) {
      toast.error('Selecciona el nuevo rol.');
      return;
    }

    if (newRoleCode === 'admin' && !isAdmin) {
      toast.error(
        'Solo un administrador puede asignar el rol Administrador.',
      );
      return;
    }

    try {
      setIsUpdatingRole(true);

      await usersService.updateRole({
        userId: selectedUser.id,
        roleCode: newRoleCode,
      });

      toast.success(
        'El rol del usuario se actualizó correctamente.',
      );

      setRoleDialogOpen(false);
      setSelectedUser(null);

      // Actualizar la tabla con los datos de Supabase.
      await refetch();
    } catch (updateError) {
      toast.error(
        updateError instanceof Error
          ? updateError.message
          : 'No se pudo actualizar el rol del usuario.',
      );
    } finally {
      setIsUpdatingRole(false);
    }
  }

  return (
    <>
      <PageHeader
        title="Usuarios"
        description="Personas con acceso al sistema en tu empresa."
        breadcrumbs={[
          { label: 'Inicio', to: '/' },
          { label: 'Seguridad' },
          { label: 'Usuarios' },
        ]}
        actions={
          can('users.manage') && (
            <Button onClick={() => setDialogOpen(true)}>
              <UserPlus />
              Nuevo usuario
            </Button>
          )
        }
      />

      <Card className="overflow-hidden">
        {isLoading ? (
          <div className="space-y-3 p-6">
            {Array.from({ length: 5 }).map((_, index) => (
              <Skeleton key={index} className="h-10" />
            ))}
          </div>
        ) : isError ? (
          <EmptyState
            icon={UsersIcon}
            title="No se pudieron cargar los usuarios"
            description={(error as Error)?.message}
          />
        ) : !users || users.length === 0 ? (
          <EmptyState
            icon={UsersIcon}
            title="Sin usuarios visibles"
            description="No tienes usuarios asignados o tu rol no permite listarlos."
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-border bg-muted/40 text-left text-xs uppercase tracking-wide text-muted-foreground">
                  <th className="px-4 py-3 font-medium">
                    Nombre
                  </th>

                  <th className="px-4 py-3 font-medium">
                    Correo
                  </th>

                  <th className="px-4 py-3 font-medium">
                    Roles
                  </th>

                  <th className="px-4 py-3 font-medium">
                    Estado
                  </th>

                  <th className="px-4 py-3 font-medium">
                    Alta
                  </th>

                  {/* La columna solo aparece para administradores. */}
                  {isAdmin && (
                    <th className="px-4 py-3 font-medium">
                      Acciones
                    </th>
                  )}
                </tr>
              </thead>

              <tbody className="divide-y divide-border">
                {users.map((user) => (
                  <tr
                    key={user.id}
                    className="hover:bg-muted/30"
                  >
                    <td className="px-4 py-3 font-medium">
                      {user.fullName}
                    </td>

                    <td className="px-4 py-3 text-muted-foreground">
                      {user.email}
                    </td>

                    <td className="px-4 py-3">
                      <div className="flex flex-wrap gap-1">
                        {user.roles.length > 0 ? (
                          user.roles.map((role) => (
                            <Badge
                              key={role}
                              variant="outline"
                            >
                              {role}
                            </Badge>
                          ))
                        ) : (
                          <span className="text-muted-foreground">
                            —
                          </span>
                        )}
                      </div>
                    </td>

                    <td className="px-4 py-3">
                      <StatusBadge status={user.status} />
                    </td>

                    <td className="px-4 py-3 text-muted-foreground">
                      {format(
                        new Date(user.createdAt),
                        'dd MMM yyyy',
                        { locale: es },
                      )}
                    </td>

                    {/* El botón solo aparece para administradores. */}
                    {isAdmin && (
                      <td className="px-4 py-3">
                        <Button
                          type="button"
                          variant="outline"
                          onClick={() =>
                            handleOpenRoleDialog(user)
                          }
                        >
                          <Pencil />
                          Cambiar rol
                        </Button>
                      </td>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      {/* Ventana para crear usuarios. */}
      <Dialog
        open={dialogOpen}
        onClose={() =>
          !createUser.isPending && setDialogOpen(false)
        }
        title="Crear nuevo usuario"
        description="Se enviará una invitación al correo electrónico para que configure su acceso."
      >
        <form
          onSubmit={handleCreateUser}
          className="space-y-4"
        >
          <div className="space-y-2">
            <Label htmlFor="new-user-name">
              Nombre completo
            </Label>

            <Input
              id="new-user-name"
              autoComplete="name"
              value={fullName}
              onChange={(event) =>
                setFullName(event.target.value)
              }
              required
              maxLength={120}
              placeholder="Nombre y apellido"
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="new-user-email">
              Correo electrónico
            </Label>

            <Input
              id="new-user-email"
              type="email"
              autoComplete="email"
              value={email}
              onChange={(event) =>
                setEmail(event.target.value)
              }
              required
              maxLength={254}
              placeholder="usuario@empresa.com"
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="new-user-role">
              Rol
            </Label>

            <Select
              id="new-user-role"
              value={roleCode}
              onChange={(event) =>
                setRoleCode(event.target.value)
              }
              options={roleOptions.filter(
                (role) =>
                  role.value !== 'admin' || isAdmin,
              )}
              placeholder="Selecciona un rol"
            />
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => setDialogOpen(false)}
              disabled={createUser.isPending}
            >
              Cancelar
            </Button>

            <Button
              type="submit"
              loading={createUser.isPending}
            >
              Crear usuario
            </Button>
          </div>
        </form>
      </Dialog>

      {/* Ventana para cambiar el rol de un usuario. */}
      <Dialog
        open={roleDialogOpen}
        onClose={() => {
          if (!isUpdatingRole) {
            setRoleDialogOpen(false);
            setSelectedUser(null);
          }
        }}
        title="Cambiar rol del usuario"
        description={
          selectedUser
            ? `Selecciona el nuevo rol para ${selectedUser.fullName}.`
            : 'Selecciona el nuevo rol del usuario.'
        }
      >
        <form
          onSubmit={handleUpdateRole}
          className="space-y-4"
        >
          <div className="space-y-2">
            <Label htmlFor="edit-user-role">
              Nuevo rol
            </Label>

            <Select
              id="edit-user-role"
              value={newRoleCode}
              onChange={(event) =>
                setNewRoleCode(event.target.value)
              }
              options={roleOptions.filter(
                (role) =>
                  role.value !== 'admin' || isAdmin,
              )}
              placeholder="Selecciona un rol"
            />
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => {
                setRoleDialogOpen(false);
                setSelectedUser(null);
              }}
              disabled={isUpdatingRole}
            >
              Cancelar
            </Button>

            <Button
              type="submit"
              loading={isUpdatingRole}
            >
              Guardar cambios
            </Button>
          </div>
        </form>
      </Dialog>
    </>
  );
}