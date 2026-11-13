# MotechicoFarms — Estado final del proyecto

Documento de cierre que consolida lo construido a lo largo de las 10 fases de desarrollo. Sirve como referencia para quien reciba, despliegue o continúe el sistema.

## Resumen

MotechicoFarms es un ERP de almacén, compras, inventario, despacho y cuentas por pagar, en español, para operación multiempresa. Está construido con un frontend React + TypeScript y un backend PostgreSQL (compatible con Supabase) donde la seguridad se aplica con Row Level Security como línea de defensa principal.

El sistema está funcionalmente completo y endurecido para producción. Todo el backend fue verificado ejecutando SQL contra un PostgreSQL real; el frontend compila sin errores de tipo, pasa su suite de pruebas y no tiene módulos pendientes (ningún placeholder).

## Métricas

| Métrica | Valor |
|---|---|
| Migraciones SQL | 32 (aplican en orden desde cero) |
| Funciones SQL | 42 |
| Tablas de negocio | 45 |
| Líneas de SQL | ~4,300 |
| Líneas de TypeScript | ~13,400 |
| Módulos de frontend | 27 |
| Permisos definidos | 39 (+ los añadidos en fases posteriores) |
| Roles de sistema | 6 (admin, compras, recepción, despacho, cxp, consulta) |
| Pruebas unitarias | 38 (vitest) |
| Pruebas E2E | 4 (Playwright) |

## Arquitectura

- **Frontend**: React 18 + TypeScript estricto + Vite. Estructura por features (`src/features/<módulo>`), cada uno con tipos, esquemas Zod, servicio, hooks (TanStack Query) y páginas. Estado de servidor con TanStack Query; formularios con React Hook Form + Zod; gráficos con Recharts.
- **Backend**: PostgreSQL con RLS en toda tabla de negocio. Las operaciones críticas (mover inventario, aplicar pagos, aprobar documentos) pasan por funciones `SECURITY DEFINER` atómicas, nunca por escrituras directas del cliente.
- **Seguridad**: multiempresa aislada por `company_id` + RLS. El frontend solo mejora la experiencia (oculta lo que el usuario no puede usar); jamás protege datos por sí mismo. Auditoría de seguridad ejecutada: sin escalada de privilegios ni fuga entre empresas.
- **Aislamiento del inventario**: `inventory_movements` (Kardex) es un libro inmutable append-only; `inventory_balances` es la caché derivada. Todo cambio de stock pasa por `apply_inventory_movement` (costo promedio ponderado, rechazo de stock insuficiente, seguro ante concurrencia).

## Módulos por fase

| Fase | Entrega |
|---|---|
| 1 | Seguridad: empresas, sucursales, almacenes, perfiles, roles, permisos, RLS |
| 2 | Catálogos: categorías, marcas, unidades, productos, suplidores |
| 3 | Inventario: Kardex inmutable, balances, ajustes, conteos, transferencias |
| 4 | Compras: solicitudes, órdenes, recepciones (mueven inventario) |
| 5 | Despacho: pedidos con reserva de stock, conduces, devoluciones |
| 6 | Cuentas por pagar: facturas, pagos multi-factura, estado de cuenta |
| 7 | Dashboard con KPIs reales y reportes analíticos exportables |
| 8 | Auditoría automática por triggers, parámetros del sistema, notificaciones |
| 9 | Endurecimiento: hardening RLS, revocación de anon, Docker, CI/CD, E2E |
| 10 | Aprobación de OC por monto, PDF de conduces con QR, adjuntos (Storage) |

## Piezas verificadas contra PostgreSQL real

Cada fase de backend se verificó ejecutando su lógica contra una base de datos real, con un usuario no-superusuario para probar el RLS de verdad. Comportamientos confirmados, entre otros:

- Costo promedio ponderado exacto y rechazo de stock insuficiente.
- Concurrencia segura en retiros y en reservas (sin sobreventa ni sobre-reserva).
- Kardex inmutable (los triggers rechazan mutaciones).
- Recepciones que mueven inventario; mercancía dañada excluida.
- Ciclo de despacho con conservación de existencias (inicial − despachado + devuelto).
- Matemática de saldos de CxP exacta, con guardas de sobrepago y rechazo entre suplidores.
- Agregaciones de dashboard/reportes correctas y aisladas por empresa.
- Auditoría que captura INSERT/UPDATE/DELETE con el usuario y los campos cambiados, ignorando cambios no significativos.
- Aprobación de OC por monto: bloqueo sobre el umbral hasta un aprobador de alto nivel.
- Sin escalada de privilegios; `anon` sin acceso al esquema.

## Infraestructura de producción

- `Dockerfile` multi-stage (build con Node, runtime con nginx no-root) y `docker-compose.yml`.
- `nginx.conf` con fallback SPA, compresión y cabeceras de seguridad (CSP, X-Frame-Options, etc.).
- `.github/workflows/ci.yml`: typecheck, lint, pruebas unitarias, build y E2E en cada push/PR.
- `ErrorBoundary` de nivel de app con punto de integración para Sentry.
- `DEPLOYMENT.md` con la guía y el checklist de despliegue.

## Pendiente: solo operativo del despliegue en vivo

Estas piezas están implementadas en código pero requieren un proyecto Supabase real para ejercitarse; no se pueden probar en un entorno sin servicios en vivo:

- **Supabase Storage** para adjuntos: el código de subida/URL firmada está completo; la migración `0032` crea el bucket y sus políticas solo si el esquema `storage` existe. Requiere el proyecto en vivo.
- **Envío de correos** (recuperación de contraseña, invitaciones): depende de la configuración de Auth de Supabase.
- **Datos base reales**: sustituir el `seed.sql` de ejemplo por las empresas, sucursales, almacenes y usuario administrador reales.
- **Ajuste de la CSP** en `nginx.conf` al dominio real de Supabase.
- **Sentry** (opcional): definir `VITE_SENTRY_DSN`.

El PDF de conduces con QR sí está verificado de verdad, porque jsPDF se ejecuta headless sin servicios externos.

## Optimizaciones futuras posibles (no bloqueantes)

- Vistas materializadas para reportes si el volumen crece mucho (hoy las funciones SQL rinden bien).
- Detalle línea por línea en facturas de suplidores (hoy se capturan montos resumidos; la tabla de líneas existe).
- Flujos de aprobación por más de dos niveles (hoy: estándar + alto monto).
- Generación de más documentos en PDF (órdenes de compra, facturas).

## Cómo desplegar

Ver `DEPLOYMENT.md`. En resumen: aplicar las migraciones `0001`–`0032` en orden, cargar los datos base, configurar `.env` con la URL y la anon key de Supabase, y levantar el frontend con Docker o como estático. El checklist de producción está al final de esa guía.
