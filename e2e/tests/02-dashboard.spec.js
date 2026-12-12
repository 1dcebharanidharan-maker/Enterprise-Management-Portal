import { test, expect } from '@playwright/test';
import { LoginPage }    from '../pages/LoginPage.js';
import { DashboardPage } from '../pages/DashboardPage.js';
import { ADMIN, MANAGER, EMPLOYEE } from '../fixtures/users.js';

test.describe('Dashboard', () => {

  test.beforeEach(async ({ page }) => {
    const lp = new LoginPage(page);
    await lp.goto();
    await lp.loginAndWaitForDashboard(ADMIN.email, ADMIN.password);
  });

  test('shows all 6 stat cards', async ({ page }) => {
    const dp = new DashboardPage(page);
    await expect(page.locator('.card').filter({ hasText: 'Total Users' })).toBeVisible();
    await expect(page.locator('.card').filter({ hasText: 'Active Users' })).toBeVisible();
    await expect(page.locator('.card').filter({ hasText: 'Inactive Users' })).toBeVisible();
    await expect(page.locator('.card').filter({ hasText: 'Total Departments' })).toBeVisible();
    await expect(page.locator('.card').filter({ hasText: 'Total Managers' })).toBeVisible();
    await expect(page.locator('.card').filter({ hasText: 'New This Month' })).toBeVisible();
  });

  test('stat cards show numeric values from MySQL', async ({ page }) => {
    const dp = new DashboardPage(page);
    // Total users should be at least the 8 seeded users
    const total = await dp.getTotalUsers();
    expect(total).toBeGreaterThanOrEqual(8);
  });

  test('user growth chart is visible', async ({ page }) => {
    await expect(page.locator('h2').filter({ hasText: /user registration/i })).toBeVisible();
    // Recharts renders an SVG
    await expect(page.locator('.recharts-wrapper').first()).toBeVisible();
  });

  test('department bar chart is visible', async ({ page }) => {
    await expect(page.locator('h2').filter({ hasText: /employees by department/i })).toBeVisible();
  });

  test('status pie chart is visible', async ({ page }) => {
    await expect(page.locator('h2').filter({ hasText: /user status distribution/i })).toBeVisible();
  });

  test('recent activity feed is visible for admin', async ({ page }) => {
    await expect(page.locator('h2').filter({ hasText: /recent activity/i })).toBeVisible();
    // Should show at least one seeded log entry
    const entries = page.locator('text=Created user');
    await expect(entries.first()).toBeVisible({ timeout: 5000 });
  });

  test('employee does not see recent activity section', async ({ page }) => {
    // Log out and log back in as employee
    await page.getByRole('button', { name: /logout/i }).first().click();
    await page.waitForURL('**/login');

    const lp = new LoginPage(page);
    await lp.loginAndWaitForDashboard(EMPLOYEE.email, EMPLOYEE.password);

    // Employee should NOT see recent activity
    await expect(page.locator('h2').filter({ hasText: /recent activity/i })).not.toBeVisible();
  });

  test('employee does not see Users menu in sidebar', async ({ page }) => {
    await page.getByRole('button', { name: /logout/i }).first().click();
    await page.waitForURL('**/login');

    const lp = new LoginPage(page);
    await lp.loginAndWaitForDashboard(EMPLOYEE.email, EMPLOYEE.password);

    await expect(page.locator('nav').getByText('Users')).not.toBeVisible();
  });

  test('manager sees dashboard but not activity logs menu', async ({ page }) => {
    await page.getByRole('button', { name: /logout/i }).first().click();
    await page.waitForURL('**/login');

    const lp = new LoginPage(page);
    await lp.loginAndWaitForDashboard(MANAGER.email, MANAGER.password);

    await expect(page.locator('.card').filter({ hasText: 'Total Users' })).toBeVisible();
    await expect(page.locator('nav').getByText('Activity Logs')).not.toBeVisible();
  });
});
