# MotechicoFarms

Sistema empresarial de gestión de almacenes, compras, recepción, inventario, transferencias, despacho por conduce y cuentas por pagar.

Construido con React + TypeScript + Vite en el frontend y Supabase (PostgreSQL) en el backend, con Row Level Security como capa de seguridad principal.

---

## Estado del proyecto

El sistema se construye por fases; cada fase queda funcional y compilable.

### Fase 1 — Fundamento (completa) ✅

- Proyecto Vite + React 18 + TypeScript estricto.
- Identidad visual empresarial (azul y gris) con sistema de tokens en variables CSS.
- Layout: menú lateral azul oscuro colapsable, drawer móvil, barra superior, menú de usuario, breadcrumbs.
- Menú principal completo (todos los módulos), filtrado por permisos.
- Autenticación real con Supabase Auth: inicio y cierre de sesión, recuperación y restablecimiento de contraseña, cambio de contraseña desde el perfil.
- Sesión con roles, permisos y almacenes; renovación segura de token.
- Guards de ruta: autenticación, invitado y por permiso.
- Pantallas funcionales: Dashboard, Perfil, Usuarios (lista real vía RLS), Roles y permisos.
- Modelo de datos de seguridad con migraciones SQL versionadas.
- Row Level Security con aislamiento multicompañía verificado.
- Catálogo de 39 permisos y 6 roles de sistema (Administrador, Compras, Recepción, Despacho, Cuentas por Pagar, Consulta).
- Pruebas unitarias del motor de permisos.

### Fase 2 — Catálogos maestros (completa) ✅

- Productos: CRUD completo con categorías, marcas, unidades, control de inventario/lote/vencimiento, costos y dimensiones; búsqueda, filtros y paginación en servidor.
- Suplidores: CRUD completo con identificación fiscal, crédito, contacto y estado.
- Almacenes: CRUD completo vinculado a sucursales (mejora el placeholder de Fase 1).
- Catálogos de soporte: categorías, marcas y unidades de medida gestionables por pestañas.
- Migraciones SQL con FKs, índices, restricciones únicas por empresa y check constraints.
- RLS por empresa y por permiso en todas las tablas nuevas, verificado con pruebas de aislamiento.
- Borrado lógico seguro vía función `soft_delete_record` (SECURITY DEFINER), que resuelve el conflicto entre RLS de lectura y el marcado de `deleted_at`.
- Componentes reutilizables: Dialog, ConfirmDialog, Select, Textarea, Switch, Tabs, Pagination.

### Fase 3 — Inventario y operaciones (completa) ✅

- Motor transaccional de inventario (`apply_inventory_movement`): atómico, con bloqueo de fila (seguro ante concurrencia, verificado contra oversell), costo promedio ponderado y validación de existencias.
- Kardex inmutable (`inventory_movements`): append-only, protegido por triggers que rechazan UPDATE/DELETE, con existencia anterior/posterior y documento de origen.
- Saldos de inventario (`inventory_balances`) con estados calculados (disponible, bajo mínimo, agotado) y visor de Kardex por producto/almacén.
- Ajustes de inventario: crear y aplicar, con 9 tipos (pérdida, avería, vencimiento, etc.).
- Conteo físico: crear, congelar stock teórico, registrar conteo, finalizar con ajuste automático por diferencias.
- Transferencias entre almacenes: ciclo completo (crear → enviar → recibir parcial/total) con stock en tránsito y trazabilidad, verificado con conservación de existencias.
- Correlativos (`next_document_number`): secuencias por empresa/tipo/año, seguras ante concurrencia.
- RLS: balances y Kardex de solo lectura desde el cliente (los escriben las funciones SECURITY DEFINER); documentos por permiso view/manage.

### Fase 4 — Compras y recepciones (completa) ✅

- Solicitudes de compra: crear con prioridad, área y líneas; aprobar/rechazar; convertir en orden.
- Órdenes de compra: crear con líneas (precio, ITBIS), cálculo automático de subtotal/impuestos/total, aprobación, y seguimiento de cantidad recibida por línea.
- Recepción de mercancía (`confirm_receipt`): la función clave que conecta compras con inventario — mueve stock vía `apply_inventory_movement` (tipo `receipt`), maneja recepciones parciales, excluye mercancía dañada, actualiza la orden a parcial/recibida, todo atómico.
- Conversión solicitud→orden (`convert_request_to_order`) copiando líneas y sugiriendo precios.
- Correlativos independientes por tipo (SOL, OC, REC).
- RLS por permiso (view/manage) para los tres módulos.

### Fase 5 — Despacho y devoluciones (completa) ✅

- Reserva de inventario (`reserve_inventory` / `release_inventory`): aparta stock disponible sin descontar ni tocar el Kardex; segura ante concurrencia (verificada contra sobre-reserva).
- Pedidos de despacho: crear con cliente y líneas; aprobar (reserva stock); despachar (descuenta vía `apply_inventory_movement` tipo `dispatch` + libera reserva + genera conduce); marcar entregado.
- Conduces (notas de entrega): generados automáticamente al despachar, con transportista, placa y conductor.
- Devoluciones: reingresan stock al inventario (opcional por línea), con validación de no devolver más de lo despachado; actualizan el pedido a parcial/devuelto.
- Flujo verificado con conservación de existencias (inicial − despachado + devuelto).
- RLS por permiso (view/manage) para pedidos, conduces y devoluciones; nuevos permisos de devoluciones otorgados al rol despacho.

### Fase 6 — Cuentas por pagar (completa) ✅

- Facturas de suplidores: registrar con subtotal/impuestos/total, vinculables a una OC; saldo (`balance`) derivado automáticamente; estados pendiente → parcial → pagada.
- Pagos a suplidores (`apply_payment`): registrar un pago y aplicarlo a una o varias facturas en un flujo transaccional; valida que no se pague más que el saldo de cada factura ni más que el monto del pago.
- Aplicaciones pago↔factura (`payment_applications`): libro de enlace que permite pagos multi-factura y facturas multi-pago; escrito solo por la función SECURITY DEFINER.
- Estado de cuenta (`supplier_statement`): consolida facturas, pagos y saldo por suplidor, con totales.
- Restricción única de NCF por suplidor para evitar duplicados.
- Verificado con matemática de saldos exacta y todos los guardas de sobrepago.

### Fase 7 — Dashboard y reportes (completa) ✅

- Panel principal con KPIs reales: productos activos, valor del inventario, bajo mínimo, agotados, órdenes por recibir, despachos pendientes, facturas por pagar y saldo vencido.
- Gráficos (Recharts): compras por mes (últimos 12) y antigüedad de cuentas por pagar por tramos.
- Reportes con pestañas: valorización de inventario (por almacén), productos bajo mínimo, y productos más movidos (7/30/90 días).
- Exportación a CSV (con BOM para acentos en Excel y escape de comas/comillas).
- Todas las agregaciones vía funciones SQL SECURITY DEFINER que filtran por empresa y exigen permiso de lectura; verificado el aislamiento entre empresas.

### Fase 8 — Auditoría, parámetros y notificaciones (completa) ✅

- Auditoría automática por triggers: un trigger genérico (`record_audit`) sobre 13 tablas de negocio registra INSERT/UPDATE/DELETE en `audit_logs`, con datos anterior/nuevo en JSONB, campos modificados y usuario; ignora cambios no significativos (solo `updated_at`). Sin tocar código de aplicación.
- Visor de auditoría con filtros por módulo y operación, paginado, y resolución del nombre del usuario.
- Parámetros del sistema (`system_parameters` + `get_parameter`/`set_parameter`): clave/valor tipado por empresa (ITBIS por defecto, moneda, umbral de aprobación de OC, etc.), con página de configuración.
- Notificaciones por usuario (`notifications` + `create_notification`/`mark_notifications_read`): privadas por destinatario vía RLS, con campana en el encabezado y contador de no leídas.
- **Hito: todas las rutas tienen página real; se eliminó el último `ModulePlaceholder`.**

Nota de alcance: los adjuntos (recepciones, conduces, facturas) tienen las tablas en el esquema pero el almacenamiento (Supabase Storage) se conecta en producción, fuera del sandbox. Los flujos de aprobación multinivel por monto siguen diferidos.

### Fase 9 — Endurecimiento para producción (completa) ✅

- Auditoría de seguridad ejecutada contra PostgreSQL real: se confirmó que **no hay escalada de privilegios** (un usuario sin `users.manage` no puede auto-asignarse admin ni tocar roles de sistema) ni **fuga de datos entre empresas**.
- Endurecimiento RLS (`0029`): las políticas `FOR ALL` de la Fase 1 se reemplazan por INSERT/UPDATE/DELETE explícitas (defensa en profundidad).
- Revocación de `anon` (`0030`): el rol sin autenticar pierde todo acceso al esquema (se detectó y cerró un SELECT residual sobre `permissions`). Más constraints defensivos (reserved ≤ quantity, costo ≥ 0).
- `ErrorBoundary` de nivel de app para evitar pantallas en blanco, con punto de integración para Sentry.
- Contenerización: `Dockerfile` multi-stage (build + nginx no-root), `nginx.conf` con CSP y headers de seguridad, `docker-compose.yml`.
- CI/CD: `.github/workflows/ci.yml` (typecheck · lint · test · build · E2E).
- Pruebas E2E con Playwright (`e2e/`): humo de rutas públicas, validación de login y protección de rutas.
- Documentación de despliegue (`DEPLOYMENT.md`) con checklist de producción.
- Verificación de regresión: el flujo completo de negocio (inventario, despacho con reservas, CxP, auditoría) sigue intacto tras el endurecimiento.

Nota de alcance: los navegadores de Playwright no pudieron descargarse en el entorno de construcción (allowlist de red), pero los tests están escritos, se descubren correctamente y corren en el CI (que sí instala Chromium). La conexión de Supabase Storage para adjuntos y la generación de PDF/QR de conduces requieren credenciales y servicios en vivo; quedan documentadas para el despliegue real. Las vistas materializadas para reportes a gran escala se dejan como optimización futura (los reportes por función SQL rinden bien en volúmenes normales).

### Fase 10 — Piezas de producción y aprobación por monto (completa) ✅

- Aprobación multinivel de OC por monto (`0031`): `approve_purchase_order` exige el permiso `purchase_orders.approve_high` cuando el total supera el parámetro `po_approval_threshold`. Verificado: sin umbral aprueba todo, sobre umbral bloquea (42501) hasta un aprobador de alto nivel, umbral 0 desactiva el control.
- PDF de conduces con QR: generación en el navegador (jsPDF + qrcode) con encabezado de empresa, datos de cliente/transporte, tabla de productos, código QR de verificación y firmas. Verificado headless (genera `%PDF` válido). Botón de descarga en la página de conduces.
- Adjuntos vía Supabase Storage (`0032`): bucket privado `attachments` con RLS que aísla por empresa (el `company_id` es la primera carpeta del path); servicio de subida con URL firmada temporal para ver/descargar; panel integrado en el detalle de recepciones. Se limpiaron políticas RLS redundantes de la tabla de adjuntos.
- Verificación de regresión: el flujo completo (inventario, despacho, conduce, CxP, auditoría) sigue intacto.

Nota de alcance: el bucket de Storage y las URL firmadas requieren un proyecto Supabase en vivo; la migración detecta si el esquema `storage` existe y se omite limpiamente en entornos sin él. El PDF se verifica de verdad porque jsPDF corre headless.

### Próximas fases

| Fase | Contenido |
|------|-----------|
| 4 | Solicitudes y órdenes de compra, aprobaciones, recepciones |
| 5 | Pedidos de despacho, conduces, despachos, devoluciones |
| 6 | Facturas, cuentas por pagar, pagos, estado de cuenta |
| 7 | Dashboard con datos reales, reportes, exportaciones, gráficos |

---

## Requisitos

- Node.js 20 o superior
- Una cuenta y proyecto de [Supabase](https://supabase.com)
- (Opcional) [Supabase CLI](https://supabase.com/docs/guides/cli) para desarrollo local

---

## Puesta en marcha

### 1. Instalar dependencias

```bash
npm install
```

### 2. Configurar variables de entorno

Copia el archivo de ejemplo y complétalo con las credenciales de tu proyecto Supabase:

```bash
cp .env.example .env
```

En `.env` (solo claves públicas con prefijo `VITE_`):

```env
VITE_APP_NAME=MotechicoFarms
VITE_APP_ENV=development
VITE_SUPABASE_URL=https://tu-proyecto.supabase.co
VITE_SUPABASE_ANON_KEY=tu-anon-key
```

> La `service_role` **nunca** se coloca aquí ni en ninguna variable `VITE_`. Vive solo en el servidor / Edge Functions.

### 3. Aplicar las migraciones a Supabase

Con Supabase CLI:

```bash
supabase link --project-ref <tu-project-ref>
supabase db push
```

O ejecuta manualmente, en orden, los archivos de `supabase/migrations/` desde el editor SQL de Supabase.

### 4. Crear el primer administrador

1. En el panel de Supabase → Authentication → Add user, crea el usuario administrador. El perfil se genera solo (trigger `handle_new_user`).
2. En el editor SQL, ejecuta el bloque comentado al final de `supabase/seed.sql` reemplazando el correo, para asignarle empresa, rol `admin` y almacén.

### 5. Ejecutar en desarrollo

```bash
npm run dev
```

La app queda en `http://localhost:5173`.

---

## Scripts

| Comando | Descripción |
|---------|-------------|
| `npm run dev` | Servidor de desarrollo |
| `npm run build` | Compilación de producción (typecheck + bundle) |
| `npm run preview` | Previsualizar el build |
| `npm run typecheck` | Verificación de tipos sin emitir |
| `npm run lint` | ESLint |
| `npm run test` | Pruebas con Vitest |

---

## Estructura

```
src/
├── app/            # Router, providers, layouts, guards
├── components/     # UI base, formularios, tablas, compartidos
├── features/       # Módulos por dominio (auth, dashboard, users, roles…)
├── config/         # Entorno y navegación
├── lib/            # Cliente Supabase, utilidades
├── types/          # Tipos de base de datos
└── test/           # Configuración de pruebas

supabase/
├── migrations/     # Migraciones SQL versionadas
├── seed.sql        # Datos de desarrollo
└── config.toml     # Configuración de Supabase CLI
```

---

## Seguridad

- **RLS activo** en todas las tablas de negocio; nada es visible sin política explícita.
- **Aislamiento multicompañía**: un usuario solo accede a los datos de su empresa. Verificado con pruebas de aislamiento.
- **Permisos en la base de datos**: las funciones `has_permission`, `is_admin` y `has_warehouse_access` se evalúan en PostgreSQL, no solo en el frontend.
- **Menor privilegio**: los roles conceden únicamente los permisos necesarios.
- La verificación de permisos del frontend controla la *experiencia* (qué se muestra); la autorización real está en RLS y, en fases posteriores, en Edge Functions.

---

## Migraciones incluidas

| Archivo | Contenido |
|---------|-----------|
| `0001_security_foundation.sql` | Empresas, sucursales, almacenes, perfiles, roles, permisos, asignaciones, triggers |
| `0002_security_functions.sql` | Funciones auxiliares de seguridad para RLS |
| `0003_security_rls.sql` | Políticas RLS de la capa de seguridad |
| `0004_permissions_and_roles.sql` | Catálogo de permisos y 6 roles de sistema |
| `0005_grants.sql` | Privilegios de tabla para el rol `authenticated` |
| `0006_catalogs.sql` | Categorías, marcas, unidades, productos, suplidores, relaciones |
| `0007_catalogs_rls.sql` | RLS de los catálogos por empresa y permiso |
| `0008_fix_softdelete_policies.sql` | Separa políticas de modificación por comando |
| `0009_soft_delete_function.sql` | Función RPC de borrado lógico seguro |
| `0010_inventory_core.sql` | Balances, Kardex inmutable y correlativos |
| `0011_inventory_movement_fn.sql` | Motor transaccional de movimientos |
| `0012_inventory_documents.sql` | Ajustes, conteos y transferencias |
| `0013_document_functions.sql` | Funciones de aplicar ajuste, conteo, transferencia |
| `0014_inventory_rls.sql` | RLS del núcleo de inventario |
| `0015_purchases.sql` | Solicitudes y órdenes de compra |
| `0016_goods_receipts.sql` | Recepción de mercancía |
| `0017_purchase_functions.sql` | Convertir, aprobar, confirmar recepción |
| `0018_purchases_rls.sql` | RLS de compras |
| `0019_reserve_inventory.sql` | Reserva y liberación de stock |
| `0020_dispatch.sql` | Pedidos, conduces y devoluciones |
| `0021_dispatch_functions.sql` | Aprobar, despachar, entregar, devolver |
| `0022_dispatch_rls.sql` | Permisos de devoluciones y RLS de despacho |
| `0023_accounts_payable.sql` | Facturas, pagos y aplicaciones |
| `0024_payment_functions.sql` | Aplicar pago, recalcular estado, estado de cuenta |
| `0025_ap_rls.sql` | RLS de cuentas por pagar |
| `0026_dashboard_reports.sql` | Funciones de KPIs y reportes analíticos |
| `0027_audit.sql` | Auditoría automática por triggers |
| `0028_parameters_notifications.sql` | Parámetros del sistema y notificaciones |
| `0029_rls_hardening.sql` | Endurecimiento RLS (políticas explícitas) |
| `0030_revoke_anon_and_constraints.sql` | Revocación de anon y constraints defensivos |
| `0031_po_approval_threshold.sql` | Aprobación multinivel de OC por monto |
| `0032_storage_attachments.sql` | Bucket de Storage y políticas de adjuntos |
