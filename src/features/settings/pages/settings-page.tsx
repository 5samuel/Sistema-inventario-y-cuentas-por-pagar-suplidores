import { useState } from 'react';
import { Save, SlidersHorizontal } from 'lucide-react';
import { PageHeader } from '@/components/shared/page-header';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Switch } from '@/components/ui/switch';
import { Skeleton } from '@/components/ui/skeleton';
import { usePermissions } from '@/features/auth/permissions';
import { useParameters, useSetParameter } from '../hooks';
import { KNOWN_PARAMETERS } from '../service';

export function SettingsPage() {
  const { can } = usePermissions();
  const canManage = can('settings.manage');
  const { data: params, isLoading } = useParameters();
  const setParam = useSetParameter();

  // Guardamos SOLO las ediciones del usuario como capa encima de lo persistido.
  // El valor mostrado se deriva: edición > valor guardado > default. Así se
  // evita sincronizar datos del servidor al estado con un efecto.
  const [edits, setEdits] = useState<Record<string, string>>({});

  const valueOf = (key: string, fallback: string) =>
    edits[key] ?? params?.[key]?.value ?? fallback;

  const setValue = (key: string, value: string) =>
    setEdits((prev) => ({ ...prev, [key]: value }));

  const save = (key: string, valueType: string, description: string, fallback: string) => {
    setParam.mutate({ key, value: valueOf(key, fallback), valueType, description });
  };

  return (
    <>
      <PageHeader
        title="Parámetros del sistema"
        description="Ajustes generales que rigen el comportamiento de la aplicación."
        breadcrumbs={[{ label: 'Inicio', to: '/' }, { label: 'Configuración' }, { label: 'Parámetros' }]}
      />

      {isLoading ? (
        <div className="space-y-3">
          {Array.from({ length: 5 }).map((_, i) => <Skeleton key={i} className="h-20" />)}
        </div>
      ) : (
        <div className="space-y-3">
          {KNOWN_PARAMETERS.map((p) => (
            <Card key={p.key}>
              <CardContent className="flex flex-wrap items-center justify-between gap-4 p-5">
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2">
                    <SlidersHorizontal className="size-4 text-muted-foreground" />
                    <p className="font-medium">{p.label}</p>
                  </div>
                  <p className="mt-1 text-sm text-muted-foreground">{p.description}</p>
                </div>

                <div className="flex items-center gap-2">
                  {p.type === 'boolean' ? (
                    <Switch
                      checked={valueOf(p.key, p.default) === 'true'}
                      onCheckedChange={(v) => setValue(p.key, v ? 'true' : 'false')}
                      disabled={!canManage}
                    />
                  ) : (
                    <Input
                      type={p.type === 'number' ? 'number' : 'text'}
                      value={valueOf(p.key, p.default)}
                      onChange={(e) => setValue(p.key, e.target.value)}
                      disabled={!canManage}
                      className="w-40"
                    />
                  )}
                  {canManage && (
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => save(p.key, p.type, p.description, p.default)}
                      loading={setParam.isPending && setParam.variables?.key === p.key}
                    >
                      <Save className="size-4" />
                      Guardar
                    </Button>
                  )}
                </div>
              </CardContent>
            </Card>
          ))}

          {!canManage && (
            <p className="text-sm text-muted-foreground">
              Solo lectura: no tienes permiso para modificar parámetros.
            </p>
          )}
        </div>
      )}
    </>
  );
}
