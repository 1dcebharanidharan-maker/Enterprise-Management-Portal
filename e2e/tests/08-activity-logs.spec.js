import { test, expect } from '@playwright/test';
import { LoginPage } from '../pages/LoginPage.js';
import { ADMIN, MANAGER, EMPLOYEE } from '../fixtures/users.js';

test.describe('Activity Logs', () => {

  test.beforeEach(async ({ page }) => {
    const lp = new LoginPage(page);
    await lp.goto();
    await lp.loginAndWaitForDashboard(ADMIN.email, ADMIN.password);
  });

  test('activity logs page loads for admin', async ({ page }) => {
    await page.goto('/activity-logs');
    await page.waitForLoadState('networkidle');
    await expect(page.getByRole('heading', { name: /activity logs/i })).toBeVisible();
    await expect(page.locator('table')).toBeVisible();
  });

  test('seeded activity log entries are visible', async ({ page }) => {
    await page.goto('/activity-logs');
    await page.waitForLoadState('networkidle');
    await expect(page.locator('text=CREATE_USER').first()).toBeVisible({ timeout: 5000 });
  });

  test('module filter works', async ({ page }) => {
    await page.goto('/activity-logs');
    await page.waitForLoadState('networkidle');

    await page.selectOption('select[id="mod"]', 'users');
    await page.waitForLoadState('networkidle');

    const rows = page.locator('table tbody tr');
    const count = await rows.count();
    expect(count).toBeGreaterThan(0);
  });

  test('action filter works', async ({ page }) => {
    await page.goto('/activity-logs');
    await page.waitForLoadState('networkidle');

    await page.selectOption('select[id="act"]', 'CREATE_USER');
    await page.waitForLoadState('networkidle');

    await expect(page.locator('table').getByText('CREATE_USER').first()).toBeVisible();
  });

  test('pagination controls appear', async ({ page }) => {
    await page.goto('/activity-logs');
    await page.waitForLoadState('networkidle');
    await expect(page.locator('text=/showing/i')).toBeVisible();
  });

  test('manager cannot access activity logs', async ({ page }) => {
    await page.getByRole('button', { name: /logout/i }).first().click();
    await page.waitForURL('**/login');

    const lp = new LoginPage(page);
    await lp.loginAndWaitForDashboard(MANAGER.email, MANAGER.password);

    await page.goto('/activity-logs');
    await expect(page).toHaveURL(/\/unauthorized/);
  });

  test('employee cannot access activity logs', async ({ page }) => {
    await page.getByRole('button', { name: /logout/i }).first().click();
    await page.waitForURL('**/login');

    const lp = new LoginPage(page);
    await lp.loginAndWaitForDashboard(EMPLOYEE.email, EMPLOYEE.password);

    await page.goto('/activity-logs');
    await expect(page).toHaveURL(/\/unauthorized/);
  });
});
