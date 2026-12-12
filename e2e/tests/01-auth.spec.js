import { test, expect } from '@playwright/test';
import { LoginPage }   from '../pages/LoginPage.js';
import { ADMIN, MANAGER, EMPLOYEE } from '../fixtures/users.js';

test.describe('Authentication', () => {

  test('shows login page at root redirect', async ({ page }) => {
    await page.goto('/');
    await expect(page).toHaveURL(/\/login/);
    await expect(page.getByRole('heading', { name: /enterprise portal/i })).toBeVisible();
  });

  test('shows validation errors on empty submit', async ({ page }) => {
    const lp = new LoginPage(page);
    await lp.goto();
    await lp.submitButton.click();
    await expect(page.locator('.text-red-500').first()).toBeVisible();
  });

  test('shows error for wrong password', async ({ page }) => {
    const lp = new LoginPage(page);
    await lp.goto();
    await lp.login(ADMIN.email, 'WrongPassword@1');
    await expect(page.locator('text=/invalid/i')).toBeVisible({ timeout: 5000 });
  });

  test('admin can log in and reach dashboard', async ({ page }) => {
    const lp = new LoginPage(page);
    await lp.goto();
    await lp.loginAndWaitForDashboard(ADMIN.email, ADMIN.password);
    await expect(page).toHaveURL(/\/dashboard/);
    await expect(page.locator('text=Dashboard').first()).toBeVisible();
  });

  test('manager can log in and reach dashboard', async ({ page }) => {
    const lp = new LoginPage(page);
    await lp.goto();
    await lp.loginAndWaitForDashboard(MANAGER.email, MANAGER.password);
    await expect(page).toHaveURL(/\/dashboard/);
  });

  test('employee can log in and reach dashboard', async ({ page }) => {
    const lp = new LoginPage(page);
    await lp.goto();
    await lp.loginAndWaitForDashboard(EMPLOYEE.email, EMPLOYEE.password);
    await expect(page).toHaveURL(/\/dashboard/);
  });

  test('protected route redirects unauthenticated user to login', async ({ page }) => {
    await page.goto('/users');
    await expect(page).toHaveURL(/\/login/);
  });

  test('admin can log out', async ({ page }) => {
    const lp = new LoginPage(page);
    await lp.goto();
    await lp.loginAndWaitForDashboard(ADMIN.email, ADMIN.password);

    // Click logout in sidebar
    await page.getByRole('button', { name: /logout/i }).first().click();
    await expect(page).toHaveURL(/\/login/, { timeout: 5000 });
  });

  test('forgot password page loads', async ({ page }) => {
    await page.goto('/forgot-password');
    await expect(page.getByRole('heading', { name: /forgot password/i })).toBeVisible();
  });

  test('forgot password accepts any email without error', async ({ page }) => {
    await page.goto('/forgot-password');
    await page.getByLabel(/email/i).fill('anyone@test.com');
    await page.getByRole('button', { name: /send reset link/i }).click();
    await expect(page.locator('text=/check your email/i')).toBeVisible({ timeout: 5000 });
  });

  test('reset password page shows error for missing token', async ({ page }) => {
    await page.goto('/reset-password');
    await expect(page.locator('text=/invalid/i')).toBeVisible();
  });
});
