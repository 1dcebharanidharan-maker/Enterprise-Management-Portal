import { test, expect } from '@playwright/test';
import { LoginPage } from '../pages/LoginPage.js';
import { ADMIN, MANAGER, EMPLOYEE } from '../fixtures/users.js';

test.describe('Reports', () => {

  test.beforeEach(async ({ page }) => {
    const lp = new LoginPage(page);
    await lp.goto();
    await lp.loginAndWaitForDashboard(ADMIN.email, ADMIN.password);
    await page.goto('/reports');
    await page.waitForLoadState('networkidle');
  });

  test('reports page loads with three tabs', async ({ page }) => {
    await expect(page.getByRole('heading', { name: /reports/i })).toBeVisible();
    await expect(page.locator('button').filter({ hasText: /^users$/i })).toBeVisible();
    await expect(page.locator('button').filter({ hasText: /^departments$/i })).toBeVisible();
    await expect(page.locator('button').filter({ hasText: /^activity$/i })).toBeVisible();
  });

  test('user report generates records', async ({ page }) => {
    await page.locator('button').filter({ hasText: /^users$/i }).click();
    await page.getByRole('button', { name: /generate report/i }).click();
    await page.waitForLoadState('networkidle');

    await expect(page.locator('table')).toBeVisible({ timeout: 8000 });
    await expect(page.locator('table tbody tr').first()).toBeVisible();
  });

  test('user report shows seeded users', async ({ page }) => {
    await page.getByRole('button', { name: /generate report/i }).click();
    await page.waitForLoadState('networkidle');

    await expect(page.locator('table').getByText('admin@enterprise.com')).toBeVisible({ timeout: 8000 });
  });

  test('department report generates records', async ({ page }) => {
    await page.locator('button').filter({ hasText: /^departments$/i }).click();
    await page.getByRole('button', { name: /generate report/i }).click();
    await page.waitForLoadState('networkidle');

    await expect(page.locator('table')).toBeVisible({ timeout: 8000 });
    await expect(page.locator('table').getByText('HR')).toBeVisible();
  });

  test('activity report tab is visible for admin', async ({ page }) => {
    await expect(page.locator('button').filter({ hasText: /^activity$/i })).toBeVisible();
    await page.locator('button').filter({ hasText: /^activity$/i }).click();
    await page.getByRole('button', { name: /generate report/i }).click();
    await page.waitForLoadState('networkidle');
    await expect(page.locator('table')).toBeVisible({ timeout: 8000 });
  });

  test('CSV export button is present after generation', async ({ page }) => {
    await page.getByRole('button', { name: /generate report/i }).click();
    await page.waitForLoadState('networkidle');
    await expect(page.getByRole('button', { name: /csv/i })).toBeVisible({ timeout: 5000 });
  });

  test('Excel export button is present after generation', async ({ page }) => {
    await page.getByRole('button', { name: /generate report/i }).click();
    await page.waitForLoadState('networkidle');
    await expect(page.getByRole('button', { name: /excel/i })).toBeVisible({ timeout: 5000 });
  });

  test('PDF export button is present after generation', async ({ page }) => {
    await page.getByRole('button', { name: /generate report/i }).click();
    await page.waitForLoadState('networkidle');
    await expect(page.getByRole('button', { name: /pdf/i })).toBeVisible({ timeout: 5000 });
  });

  test('employee cannot access reports page', async ({ page }) => {
    await page.getByRole('button', { name: /logout/i }).first().click();
    await page.waitForURL('**/login');

    const lp = new LoginPage(page);
    await lp.loginAndWaitForDashboard(EMPLOYEE.email, EMPLOYEE.password);

    await page.goto('/reports');
    await expect(page).toHaveURL(/\/unauthorized/);
  });

  test('manager can access reports', async ({ page }) => {
    await page.getByRole('button', { name: /logout/i }).first().click();
    await page.waitForURL('**/login');

    const lp = new LoginPage(page);
    await lp.loginAndWaitForDashboard(MANAGER.email, MANAGER.password);

    await page.goto('/reports');
    await page.waitForLoadState('networkidle');
    await expect(page.getByRole('heading', { name: /reports/i })).toBeVisible();
    // Activity tab should NOT be visible for manager
    await expect(page.locator('button').filter({ hasText: /^activity$/i })).not.toBeVisible();
  });
});
