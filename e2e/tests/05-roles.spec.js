import { test, expect } from '@playwright/test';
import { LoginPage } from '../pages/LoginPage.js';
import { ADMIN, EMPLOYEE } from '../fixtures/users.js';

const ROLE_NAME = `TESTROLE${Date.now()}`.slice(0, 15);

test.describe('Role Management', () => {

  test.beforeEach(async ({ page }) => {
    const lp = new LoginPage(page);
    await lp.goto();
    await lp.loginAndWaitForDashboard(ADMIN.email, ADMIN.password);
  });

  test('roles page loads with system roles', async ({ page }) => {
    await page.goto('/roles');
    await page.waitForLoadState('networkidle');
    await expect(page.locator('text=ADMIN')).toBeVisible();
    await expect(page.locator('text=MANAGER')).toBeVisible();
    await expect(page.locator('text=EMPLOYEE')).toBeVisible();
  });

  test('system roles show lock icon — cannot be deleted', async ({ page }) => {
    await page.goto('/roles');
    await page.waitForLoadState('networkidle');
    // System role cards should not have a delete button
    const adminCard = page.locator('.card').filter({ hasText: 'System' }).first();
    await expect(adminCard.getByRole('button', { name: /delete/i })).not.toBeVisible();
  });

  test('admin can navigate to Create Role form', async ({ page }) => {
    await page.goto('/roles');
    await page.getByRole('button', { name: /add role/i }).click();
    await expect(page).toHaveURL(/\/roles\/new/);
    await expect(page.getByRole('heading', { name: /create role/i })).toBeVisible();
  });

  test('create role form validates required name', async ({ page }) => {
    await page.goto('/roles/new');
    await page.waitForLoadState('networkidle');
    await page.getByRole('button', { name: /create role/i }).click();
    await expect(page.locator('.text-red-500').first()).toBeVisible();
  });

  test('admin can create a role with permissions', async ({ page }) => {
    await page.goto('/roles/new');
    await page.waitForLoadState('networkidle');

    await page.getByLabel(/role name/i).fill(ROLE_NAME);
    // Select first two permission checkboxes
    const checkboxes = page.locator('input[type="checkbox"]');
    await checkboxes.nth(0).check();
    await checkboxes.nth(1).check();

    await page.getByRole('button', { name: /create role/i }).click();
    await expect(page).toHaveURL(/\/roles/, { timeout: 8000 });
    await expect(page.locator('text=/role created/i')).toBeVisible({ timeout: 5000 });
  });

  test('created role appears on roles page', async ({ page }) => {
    await page.goto('/roles');
    await page.waitForLoadState('networkidle');
    await expect(page.locator(`text=${ROLE_NAME}`)).toBeVisible();
  });

  test('admin can edit a role', async ({ page }) => {
    await page.goto('/roles');
    await page.waitForLoadState('networkidle');

    const card = page.locator('.card').filter({ hasText: ROLE_NAME });
    await card.getByRole('button', { name: '' }).nth(0).click(); // edit icon button

    await expect(page).toHaveURL(/\/roles\/\d+\/edit/);
    const descInput = page.getByPlaceholder(/optional description/i);
    await descInput.fill('E2E test role description');
    await page.getByRole('button', { name: /save changes/i }).click();
    await expect(page.locator('text=/role updated/i')).toBeVisible({ timeout: 5000 });
  });

  test('admin can delete a non-system role', async ({ page }) => {
    await page.goto('/roles');
    await page.waitForLoadState('networkidle');

    const card = page.locator('.card').filter({ hasText: ROLE_NAME });
    // Find the delete button (trash icon)
    await card.locator('button').nth(1).click();

    await expect(page.locator('text=/delete role/i')).toBeVisible({ timeout: 3000 });
    await page.getByRole('button', { name: /confirm/i }).click();
    await expect(page.locator('text=/role deleted/i')).toBeVisible({ timeout: 5000 });
  });

  test('employee cannot access roles page', async ({ page }) => {
    await page.getByRole('button', { name: /logout/i }).first().click();
    await page.waitForURL('**/login');

    const lp = new LoginPage(page);
    await lp.loginAndWaitForDashboard(EMPLOYEE.email, EMPLOYEE.password);

    await page.goto('/roles');
    await expect(page).toHaveURL(/\/unauthorized/);
  });
});
