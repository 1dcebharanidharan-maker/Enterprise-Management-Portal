import { test, expect } from '@playwright/test';
import { LoginPage } from '../pages/LoginPage.js';
import { ADMIN, EMPLOYEE } from '../fixtures/users.js';

test.describe('Navigation & Layout', () => {

  test.beforeEach(async ({ page }) => {
    const lp = new LoginPage(page);
    await lp.goto();
    await lp.loginAndWaitForDashboard(ADMIN.email, ADMIN.password);
  });

  test('sidebar collapses and expands', async ({ page }) => {
    // Find the collapse button
    const collapseBtn = page.locator('button').filter({ hasText: /collapse/i });
    await expect(collapseBtn).toBeVisible();

    await collapseBtn.click();
    // Sidebar should now be collapsed (w-16 not w-64)
    await expect(page.locator('aside')).toHaveClass(/w-16/);

    // Expand again
    await page.locator('aside button').last().click();
    await expect(page.locator('aside')).toHaveClass(/w-64/);
  });

  test('top navbar shows current page title', async ({ page }) => {
    await expect(page.locator('header h1').filter({ hasText: /dashboard/i })).toBeVisible();

    await page.goto('/users');
    await expect(page.locator('header h1').filter({ hasText: /users/i })).toBeVisible();
  });

  test('user menu opens and closes', async ({ page }) => {
    // Click the avatar/user button in navbar
    await page.locator('header button').last().click();
    await expect(page.locator('text=/my profile/i')).toBeVisible();

    // Close by clicking backdrop
    await page.locator('body').click({ position: { x: 100, y: 100 } });
    await expect(page.locator('text=/my profile/i')).not.toBeVisible();
  });

  test('notification bell links to notifications page', async ({ page }) => {
    await page.locator('header a[href="/notifications"]').click();
    await expect(page).toHaveURL(/\/notifications/);
  });

  test('404 page shows for unknown route', async ({ page }) => {
    await page.goto('/this-route-does-not-exist');
    await expect(page.locator('text=404')).toBeVisible();
    await expect(page.getByRole('button', { name: /back to dashboard/i })).toBeVisible();
  });

  test('unauthorized page shows for restricted route', async ({ page }) => {
    await page.getByRole('button', { name: /logout/i }).first().click();
    await page.waitForURL('**/login');

    const lp = new LoginPage(page);
    await lp.loginAndWaitForDashboard(EMPLOYEE.email, EMPLOYEE.password);

    await page.goto('/unauthorized');
    await expect(page.locator('text=/access denied/i')).toBeVisible();
    await expect(page.getByRole('button', { name: /go to dashboard/i })).toBeVisible();
  });

  test('all admin sidebar links navigate correctly', async ({ page }) => {
    const links = [
      { href: '/dashboard',     heading: /dashboard/i },
      { href: '/users',         heading: /users/i },
      { href: '/departments',   heading: /departments/i },
      { href: '/roles',         heading: /roles/i },
      { href: '/reports',       heading: /reports/i },
      { href: '/notifications', heading: /notifications/i },
      { href: '/activity-logs', heading: /activity logs/i },
      { href: '/settings',      heading: /settings/i },
    ];

    for (const { href, heading } of links) {
      await page.goto(href);
      await page.waitForLoadState('networkidle');
      await expect(page.getByRole('heading', { name: heading }).first()).toBeVisible();
    }
  });
});
