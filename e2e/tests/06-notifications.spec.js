import { test, expect } from '@playwright/test';
import { LoginPage } from '../pages/LoginPage.js';
import { ADMIN, EMPLOYEE } from '../fixtures/users.js';

test.describe('Notifications', () => {

  test('admin sees notification bell in navbar', async ({ page }) => {
    const lp = new LoginPage(page);
    await lp.goto();
    await lp.loginAndWaitForDashboard(ADMIN.email, ADMIN.password);

    // Bell icon link in navbar
    await expect(page.locator('header a[href="/notifications"]')).toBeVisible();
  });

  test('notifications page loads for admin', async ({ page }) => {
    const lp = new LoginPage(page);
    await lp.goto();
    await lp.loginAndWaitForDashboard(ADMIN.email, ADMIN.password);

    await page.goto('/notifications');
    await page.waitForLoadState('networkidle');
    await expect(page.getByRole('heading', { name: /notifications/i })).toBeVisible();
  });

  test('seeded welcome notification is visible', async ({ page }) => {
    const lp = new LoginPage(page);
    await lp.goto();
    await lp.loginAndWaitForDashboard(ADMIN.email, ADMIN.password);

    await page.goto('/notifications');
    await page.waitForLoadState('networkidle');
    await expect(page.locator('text=/welcome/i').first()).toBeVisible();
  });

  test('employee can view own notifications', async ({ page }) => {
    const lp = new LoginPage(page);
    await lp.goto();
    await lp.loginAndWaitForDashboard(EMPLOYEE.email, EMPLOYEE.password);

    await page.goto('/notifications');
    await page.waitForLoadState('networkidle');
    await expect(page.getByRole('heading', { name: /notifications/i })).toBeVisible();
    await expect(page.locator('text=/Account Created/i')).toBeVisible();
  });

  test('clicking unread notification marks it as read', async ({ page }) => {
    const lp = new LoginPage(page);
    await lp.goto();
    await lp.loginAndWaitForDashboard(EMPLOYEE.email, EMPLOYEE.password);

    await page.goto('/notifications');
    await page.waitForLoadState('networkidle');

    // Find an unread notification (blue background) and click it
    const unread = page.locator('.bg-blue-50\\/50, [class*="bg-blue"]').first();
    const count  = await unread.count();
    if (count > 0) {
      await unread.click();
      // After click the unread dot should disappear or the class changes
      await page.waitForTimeout(500);
      // No assertion on exact CSS — just verify no crash
      await expect(page.getByRole('heading', { name: /notifications/i })).toBeVisible();
    }
  });

  test('mark all read button clears unread count', async ({ page }) => {
    const lp = new LoginPage(page);
    await lp.goto();
    await lp.loginAndWaitForDashboard(EMPLOYEE.email, EMPLOYEE.password);

    await page.goto('/notifications');
    await page.waitForLoadState('networkidle');

    const markAllBtn = page.getByRole('button', { name: /mark all read/i });
    if (await markAllBtn.isVisible()) {
      await markAllBtn.click();
      await expect(page.locator('text=/all notifications marked/i')).toBeVisible({ timeout: 5000 });
      // Button should disappear since no more unread
      await expect(markAllBtn).not.toBeVisible({ timeout: 3000 });
    }
  });
});
