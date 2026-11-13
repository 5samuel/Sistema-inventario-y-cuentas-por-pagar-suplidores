import { describe, it, expect, beforeEach } from 'vitest';
import { renderHook } from '@testing-library/react';
import { usePermissions } from './permissions';
import { useAuthStore } from './store';
import type { SessionContext } from './types';

function makeSession(roles: string[], permissions: string[]): SessionContext {
  return {
    // Solo los campos relevantes para el hook de permisos.
    authUser: { id: 'u1' } as SessionContext['authUser'],
    profile: {
      id: 'u1',
      companyId: 'c1',
      fullName: 'Test',
      email: 't@e.com',
      avatarUrl: null,
      status: 'active',
    },
    roles,
    permissions,
    warehouseIds: [],
  };
}

describe('usePermissions', () => {
  beforeEach(() => {
    useAuthStore.setState({ session: null, status: 'unauthenticated' });
  });

  it('niega todo cuando no hay sesión', () => {
    const { result } = renderHook(() => usePermissions());
    expect(result.current.can('products.view')).toBe(false);
    expect(result.current.isAdmin).toBe(false);
  });

  it('concede solo los permisos asignados', () => {
    useAuthStore.setState({
      session: makeSession(['compras'], ['purchase_orders.view']),
      status: 'authenticated',
    });
    const { result } = renderHook(() => usePermissions());
    expect(result.current.can('purchase_orders.view')).toBe(true);
    expect(result.current.can('users.view')).toBe(false);
  });

  it('el rol admin concede cualquier permiso', () => {
    useAuthStore.setState({
      session: makeSession(['admin'], []),
      status: 'authenticated',
    });
    const { result } = renderHook(() => usePermissions());
    expect(result.current.can('cualquier.permiso')).toBe(true);
    expect(result.current.canAll(['a', 'b', 'c'])).toBe(true);
  });

  it('canAny y canAll evalúan correctamente', () => {
    useAuthStore.setState({
      session: makeSession(['recepcion'], ['goods_receipts.view', 'inventory.view']),
      status: 'authenticated',
    });
    const { result } = renderHook(() => usePermissions());
    expect(result.current.canAny(['x.view', 'inventory.view'])).toBe(true);
    expect(result.current.canAll(['goods_receipts.view', 'x.view'])).toBe(false);
  });
});
