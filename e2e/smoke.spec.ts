import { test, expect } from '@playwright/test';

/**
 * Pruebas de humo E2E. Verifican el camino crítico sin backend real:
 * carga de la app, pantalla de login, validación de formulario y que las
 * rutas protegidas redirigen a login cuando no hay sesión.
 *
 * No requieren Supabase: prueban el comportamiento del cliente (routing,
 * guards, validación) que es lo que puede romperse en un deploy de frontend.
 */

test.describe('Rutas públicas y protección', () => {
  test('la app carga y muestra el login', async ({ page }) => {
    await page.goto('/login');
    // El formulario de acceso debe estar presente.
    await expect(page.getByLabel(/correo|email/i)).toBeVisible();
    await expect(page.getByLabel(/contraseña|password/i)).toBeVisible();
  });

  test('valida el formulario de login al enviar vacío', async ({ page }) => {
    await page.goto('/login');
    // Envía sin completar.
    await page.getByRole('button', { name: /iniciar sesión|entrar|acceder/i }).click();
    // Debe mostrarse al menos un mensaje de validación.
    await expect(page.getByText(/obligatori|inválid|requerid/i).first()).toBeVisible();
  });

  test('una ruta protegida redirige a login sin sesión', async ({ page }) => {
    await page.goto('/almacen/inventario');
    // Sin sesión, el guard debe llevar a /login.
    await expect(page).toHaveURL(/\/login/);
  });

  test('la raíz redirige a login sin sesión', async ({ page }) => {
    await page.goto('/');
    await expect(page).toHaveURL(/\/login/);
  });
});
