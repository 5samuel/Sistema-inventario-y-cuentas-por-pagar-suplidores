import {
  LayoutDashboard,
  Package,
  Boxes,
  Warehouse,
  ArrowLeftRight,
  ClipboardCheck,
  ScanLine,
  ShoppingCart,
  FileText,
  PackageCheck,
  Truck,
  Receipt,
  CreditCard,
  Wallet,
  BarChart3,
  Users,
  ShieldCheck,
  Settings,
  Tag,
  type LucideIcon,
} from 'lucide-react';

export interface NavItem {
  label: string;
  to: string;
  icon?: LucideIcon;
  /** Permisos que habilitan el ítem; vacío = visible para todo autenticado. */
  anyOf?: string[];
}

export interface NavGroup {
  label: string;
  icon: LucideIcon;
  items: NavItem[];
}

/**
 * Estructura del menú principal (sección 4 del prompt maestro).
 * En Fase 1 solo Dashboard, Seguridad y Configuración tienen pantallas
 * reales; el resto queda declarado para que la navegación esté completa
 * y se conecte módulo a módulo en las fases siguientes.
 */
export const navigation: NavGroup[] = [
  {
    label: 'General',
    icon: LayoutDashboard,
    items: [{ label: 'Dashboard', to: '/', icon: LayoutDashboard }],
  },
  {
    label: 'Almacén',
    icon: Warehouse,
    items: [
      { label: 'Productos', to: '/almacen/productos', icon: Package, anyOf: ['products.view'] },
      { label: 'Inventario', to: '/almacen/inventario', icon: Boxes, anyOf: ['inventory.view'] },
      { label: 'Almacenes', to: '/almacen/almacenes', icon: Warehouse, anyOf: ['warehouses.view'] },
      { label: 'Transferencias', to: '/almacen/transferencias', icon: ArrowLeftRight, anyOf: ['transfers.view'] },
      { label: 'Ajustes de Inventario', to: '/almacen/ajustes', icon: ClipboardCheck, anyOf: ['adjustments.view'] },
      { label: 'Conteo Físico', to: '/almacen/conteo', icon: ScanLine, anyOf: ['stock_counts.view'] },
    ],
  },
  {
    label: 'Compras',
    icon: ShoppingCart,
    items: [
      { label: 'Solicitudes de Compra', to: '/compras/solicitudes', icon: FileText, anyOf: ['purchase_requests.view'] },
      { label: 'Órdenes de Compra', to: '/compras/ordenes', icon: ShoppingCart, anyOf: ['purchase_orders.view'] },
      { label: 'Recepción de Mercancía', to: '/compras/recepciones', icon: PackageCheck, anyOf: ['goods_receipts.view'] },
      { label: 'Suplidores', to: '/compras/suplidores', icon: Users, anyOf: ['suppliers.view'] },
    ],
  },
  {
    label: 'Despacho',
    icon: Truck,
    items: [
      { label: 'Pedidos de Despacho', to: '/despacho/pedidos', icon: FileText, anyOf: ['dispatch_orders.view'] },
      { label: 'Conduces', to: '/despacho/conduces', icon: Truck, anyOf: ['delivery_notes.view'] },
      { label: 'Devoluciones', to: '/despacho/despachos', icon: PackageCheck, anyOf: ['dispatch_returns.view'] },
    ],
  },
  {
    label: 'Cuentas por Pagar',
    icon: Wallet,
    items: [
      { label: 'Facturas de Suplidores', to: '/cxp/facturas', icon: Receipt, anyOf: ['supplier_invoices.view'] },
      { label: 'Pagos a Suplidores', to: '/cxp/pagos', icon: CreditCard, anyOf: ['supplier_payments.view'] },
      { label: 'Estado de Cuenta', to: '/cxp/estado-cuenta', icon: Wallet, anyOf: ['supplier_invoices.view'] },
    ],
  },
  {
    label: 'Reportes',
    icon: BarChart3,
    items: [
      { label: 'Reportes Analíticos', to: '/reportes', icon: BarChart3, anyOf: ['reports.view'] },
    ],
  },
  {
    label: 'Seguridad',
    icon: ShieldCheck,
    items: [
      { label: 'Usuarios', to: '/seguridad/usuarios', icon: Users, anyOf: ['users.view'] },
      { label: 'Roles y Permisos', to: '/seguridad/roles', icon: ShieldCheck, anyOf: ['roles.view'] },
      { label: 'Auditoría', to: '/seguridad/auditoria', icon: FileText, anyOf: ['audit.view'] },
    ],
  },
  {
    label: 'Configuración',
    icon: Settings,
    items: [
      { label: 'Catálogos', to: '/configuracion/catalogos', icon: Tag, anyOf: ['products.manage', 'settings.view'] },
      { label: 'Configuración', to: '/configuracion', icon: Settings, anyOf: ['settings.view'] },
    ],
  },
];
