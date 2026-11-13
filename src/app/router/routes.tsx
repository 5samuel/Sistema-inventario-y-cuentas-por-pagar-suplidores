import { createBrowserRouter, Navigate } from 'react-router-dom';
import { lazy, Suspense } from 'react';
import { AuthGuard } from '@/app/guards/auth-guard';
import { GuestGuard } from '@/app/guards/guest-guard';
import { PermissionGuard } from '@/app/guards/permission-guard';
import { AppShell } from '@/app/layouts/app-shell';
import { Spinner } from '@/components/ui/spinner';

// Carga diferida de páginas: cada ruta es su propio chunk.
const LoginPage = lazy(() =>
  import('@/features/auth/pages/login-page').then((m) => ({ default: m.LoginPage })),
);
const ForgotPasswordPage = lazy(() =>
  import('@/features/auth/pages/forgot-password-page').then((m) => ({
    default: m.ForgotPasswordPage,
  })),
);
const ResetPasswordPage = lazy(() =>
  import('@/features/auth/pages/reset-password-page').then((m) => ({
    default: m.ResetPasswordPage,
  })),
);
const DashboardPage = lazy(() =>
  import('@/features/dashboard/pages/dashboard-page').then((m) => ({
    default: m.DashboardPage,
  })),
);
const ProfilePage = lazy(() =>
  import('@/features/profile/pages/profile-page').then((m) => ({
    default: m.ProfilePage,
  })),
);
const UsersPage = lazy(() =>
  import('@/features/users/pages/users-page').then((m) => ({ default: m.UsersPage })),
);
const RolesPage = lazy(() =>
  import('@/features/roles/pages/roles-page').then((m) => ({ default: m.RolesPage })),
);
const ProductsPage = lazy(() =>
  import('@/features/products/pages/products-page').then((m) => ({
    default: m.ProductsPage,
  })),
);
const SuppliersPage = lazy(() =>
  import('@/features/suppliers/pages/suppliers-page').then((m) => ({
    default: m.SuppliersPage,
  })),
);
const WarehousesPage = lazy(() =>
  import('@/features/warehouses/pages/warehouses-page').then((m) => ({
    default: m.WarehousesPage,
  })),
);
const CatalogsPage = lazy(() =>
  import('@/features/catalogs/pages/catalogs-page').then((m) => ({
    default: m.CatalogsPage,
  })),
);
const InventoryPage = lazy(() =>
  import('@/features/inventory/pages/inventory-page').then((m) => ({
    default: m.InventoryPage,
  })),
);
const TransfersPage = lazy(() =>
  import('@/features/transfers/pages/transfers-page').then((m) => ({
    default: m.TransfersPage,
  })),
);
const AdjustmentsPage = lazy(() =>
  import('@/features/adjustments/pages/adjustments-page').then((m) => ({
    default: m.AdjustmentsPage,
  })),
);
const StockCountsPage = lazy(() =>
  import('@/features/stock-counts/pages/stock-counts-page').then((m) => ({
    default: m.StockCountsPage,
  })),
);
const PurchaseRequestsPage = lazy(() =>
  import('@/features/purchase-requests/pages/purchase-requests-page').then((m) => ({
    default: m.PurchaseRequestsPage,
  })),
);
const PurchaseOrdersPage = lazy(() =>
  import('@/features/purchase-orders/pages/purchase-orders-page').then((m) => ({
    default: m.PurchaseOrdersPage,
  })),
);
const GoodsReceiptsPage = lazy(() =>
  import('@/features/goods-receipts/pages/goods-receipts-page').then((m) => ({
    default: m.GoodsReceiptsPage,
  })),
);
const DispatchOrdersPage = lazy(() =>
  import('@/features/dispatch-orders/pages/dispatch-orders-page').then((m) => ({
    default: m.DispatchOrdersPage,
  })),
);
const DeliveryNotesPage = lazy(() =>
  import('@/features/delivery-notes/pages/delivery-notes-page').then((m) => ({
    default: m.DeliveryNotesPage,
  })),
);
const ReturnsPage = lazy(() =>
  import('@/features/returns/pages/returns-page').then((m) => ({
    default: m.ReturnsPage,
  })),
);
const SupplierInvoicesPage = lazy(() =>
  import('@/features/supplier-invoices/pages/supplier-invoices-page').then((m) => ({
    default: m.SupplierInvoicesPage,
  })),
);
const SupplierPaymentsPage = lazy(() =>
  import('@/features/supplier-payments/pages/supplier-payments-page').then((m) => ({
    default: m.SupplierPaymentsPage,
  })),
);
const AccountStatementPage = lazy(() =>
  import('@/features/account-statement/pages/account-statement-page').then((m) => ({
    default: m.AccountStatementPage,
  })),
);
const ReportsPage = lazy(() =>
  import('@/features/reports/pages/reports-page').then((m) => ({
    default: m.ReportsPage,
  })),
);
const AuditPage = lazy(() =>
  import('@/features/audit/pages/audit-page').then((m) => ({
    default: m.AuditPage,
  })),
);
const SettingsPage = lazy(() =>
  import('@/features/settings/pages/settings-page').then((m) => ({
    default: m.SettingsPage,
  })),
);
const NoAccessPage = lazy(() =>
  import('@/features/errors/no-access-page').then((m) => ({
    default: m.NoAccessPage,
  })),
);
const NotFoundPage = lazy(() =>
  import('@/features/errors/not-found-page').then((m) => ({
    default: m.NotFoundPage,
  })),
);

/** Envuelve un elemento diferido con un fallback de carga centrado. */
function lazyRoute(element: React.ReactNode) {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-[50vh] items-center justify-center">
          <Spinner className="size-6" />
        </div>
      }
    >
      {element}
    </Suspense>
  );
}

/**
 * Definición de rutas de la aplicación.
 * - Rutas públicas bajo GuestGuard (login, recuperación).
 * - Rutas privadas bajo AuthGuard + AppShell.
 * - Todos los módulos tienen página real y validan permisos con PermissionGuard.
 */
export const router = createBrowserRouter([
  {
    element: <GuestGuard />,
    children: [
      { path: '/login', element: lazyRoute(<LoginPage />) },
      { path: '/recuperar-contrasena', element: lazyRoute(<ForgotPasswordPage />) },
    ],
  },
  // Reset requiere la sesión temporal del enlace; no va en GuestGuard.
  { path: '/restablecer-contrasena', element: lazyRoute(<ResetPasswordPage />) },
  {
    element: <AuthGuard />,
    children: [
      {
        element: <AppShell />,
        children: [
          { index: true, element: lazyRoute(<DashboardPage />) },
          { path: 'perfil', element: lazyRoute(<ProfilePage />) },
          { path: 'sin-acceso', element: lazyRoute(<NoAccessPage />) },

          // Seguridad — pantallas reales en Fase 1
          {
            element: <PermissionGuard anyOf={['users.view']} />,
            children: [
              { path: 'seguridad/usuarios', element: lazyRoute(<UsersPage />) },
            ],
          },
          {
            element: <PermissionGuard anyOf={['roles.view']} />,
            children: [{ path: 'seguridad/roles', element: lazyRoute(<RolesPage />) }],
          },
          {
            element: <PermissionGuard anyOf={['audit.view']} />,
            children: [
              {
                path: 'seguridad/auditoria',
                element: lazyRoute(<AuditPage />),
              },
            ],
          },

          // ── Almacén — Fase 2 ──
          {
            element: <PermissionGuard anyOf={['products.view']} />,
            children: [
              { path: 'almacen/productos', element: lazyRoute(<ProductsPage />) },
            ],
          },
          {
            element: <PermissionGuard anyOf={['warehouses.view']} />,
            children: [
              { path: 'almacen/almacenes', element: lazyRoute(<WarehousesPage />) },
            ],
          },
          {
            element: <PermissionGuard anyOf={['inventory.view']} />,
            children: [
              { path: 'almacen/inventario', element: lazyRoute(<InventoryPage />) },
            ],
          },
          {
            element: <PermissionGuard anyOf={['transfers.view']} />,
            children: [
              { path: 'almacen/transferencias', element: lazyRoute(<TransfersPage />) },
            ],
          },
          {
            element: <PermissionGuard anyOf={['adjustments.view']} />,
            children: [
              { path: 'almacen/ajustes', element: lazyRoute(<AdjustmentsPage />) },
            ],
          },
          {
            element: <PermissionGuard anyOf={['stock_counts.view']} />,
            children: [
              { path: 'almacen/conteo', element: lazyRoute(<StockCountsPage />) },
            ],
          },
          {
            element: <PermissionGuard anyOf={['purchase_requests.view']} />,
            children: [
              { path: 'compras/solicitudes', element: lazyRoute(<PurchaseRequestsPage />) },
            ],
          },
          {
            element: <PermissionGuard anyOf={['purchase_orders.view']} />,
            children: [
              { path: 'compras/ordenes', element: lazyRoute(<PurchaseOrdersPage />) },
            ],
          },
          {
            element: <PermissionGuard anyOf={['goods_receipts.view']} />,
            children: [
              { path: 'compras/recepciones', element: lazyRoute(<GoodsReceiptsPage />) },
            ],
          },
          // ── Compras — Suplidores (Fase 2) ──
          {
            element: <PermissionGuard anyOf={['suppliers.view']} />,
            children: [
              { path: 'compras/suplidores', element: lazyRoute(<SuppliersPage />) },
            ],
          },
          {
            element: <PermissionGuard anyOf={['dispatch_orders.view']} />,
            children: [
              { path: 'despacho/pedidos', element: lazyRoute(<DispatchOrdersPage />) },
            ],
          },
          {
            element: <PermissionGuard anyOf={['delivery_notes.view']} />,
            children: [
              { path: 'despacho/conduces', element: lazyRoute(<DeliveryNotesPage />) },
            ],
          },
          {
            element: <PermissionGuard anyOf={['dispatch_returns.view']} />,
            children: [
              { path: 'despacho/despachos', element: lazyRoute(<ReturnsPage />) },
            ],
          },
          {
            element: <PermissionGuard anyOf={['supplier_invoices.view']} />,
            children: [
              { path: 'cxp/facturas', element: lazyRoute(<SupplierInvoicesPage />) },
            ],
          },
          {
            element: <PermissionGuard anyOf={['supplier_payments.view']} />,
            children: [
              { path: 'cxp/pagos', element: lazyRoute(<SupplierPaymentsPage />) },
            ],
          },
          {
            element: <PermissionGuard anyOf={['supplier_invoices.view']} />,
            children: [
              { path: 'cxp/estado-cuenta', element: lazyRoute(<AccountStatementPage />) },
            ],
          },
          {
            element: <PermissionGuard anyOf={['reports.view', 'inventory.view']} />,
            children: [
              { path: 'reportes', element: lazyRoute(<ReportsPage />) },
            ],
          },
          // ── Configuración — Catálogos (Fase 2) ──
          {
            element: <PermissionGuard anyOf={['products.manage', 'settings.view', 'settings.manage']} />,
            children: [
              { path: 'configuracion/catalogos', element: lazyRoute(<CatalogsPage />) },
            ],
          },
          {
            element: <PermissionGuard anyOf={['settings.view', 'settings.manage']} />,
            children: [
              { path: 'configuracion', element: lazyRoute(<SettingsPage />) },
            ],
          },

          { path: '*', element: lazyRoute(<NotFoundPage />) },
        ],
      },
    ],
  },
  { path: '*', element: <Navigate to="/" replace /> },
]);
