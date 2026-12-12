import { test, expect } from '@playwright/test';
import { LoginPage } from '../pages/LoginPage.js';
import { ADMIN, MANAGER, EMPLOYEE } from '../fixtures/users.js';

const DEPT_CODE = `TST${Date.now()}`.slice(0, 8);

test.describe('Department Management', () => {

  test.beforeEach(async ({ page }) => {
    const lp = new LoginPage(page);
    await lp.goto();
    await lp.loginAndWaitForDashboard(ADMIN.email, ADMIN.password);
  });

  test('department list page loads', async ({ page }) => {
    await page.goto('/departments');
    await page.waitForLoadState('networkidle');
    await expect(page.locator('table')).toBeVisible();
  });

  test('seeded departments appear in list', async ({ page }) => {
    await page.goto('/departments');
    await page.waitForLoadState('networkidle');
    await expect(page.locator('table').getByText('HR')).toBeVisible();
    await expect(page.locator('table').getByText('IT')).toBeVisible();
  });

  test('admin can navigate to Add Department form', async ({ page }) => {
    await page.goto('/departments');
    await page.getByRole('button', { name: /add department/i }).click();
    await expect(page).toHaveURL(/\/departments\/new/);
    await expect(page.getByRole('heading', { name: /add department/i })).toBeVisible();
  });

  test('add department form validates required fields', async ({ page }) => {
    await page.goto('/departments/new');
    await page.waitForLoadState('networkidle');
    await page.getByRole('button', { name: /create department/i }).click();
    await expect(page.locator('.text-red-500').first()).toBeVisible();
  });

  test('admin can create a department', async ({ page }) => {
    await page.goto('/departments/new');
    await page.waitForLoadState('networkidle');

    await page.getByLabel(/department name/i).fill('E2E Test Department');
    await page.getByLabel(/department code/i).fill(DEPT_CODE);

    await page.getByRole('button', { name: /create department/i }).click();
    await expect(page).toHaveURL(/\/departments/, { timeout: 8000 });
    await expect(page.locator('text=/department created/i')).toBeVisible({ timeout: 5000 });
  });

  test('created department appears in list', async ({ page }) => {
    await page.goto('/departments');
    await page.waitForLoadState('networkidle');
    await page.getByPlaceholder(/search/i).fill('E2E Test');
    await page.waitForTimeout(500);
    await expect(page.locator('table').getByText(DEPT_CODE.toUpperCase())).toBeVisible({ timeout: 5000 });
  });

  test('admin can edit a department', async ({ page }) => {
    await page.goto('/departments');
    await page.waitForLoadState('networkidle');
    await page.getByPlaceholder(/search/i).fill('E2E Test');
    await page.waitForTimeout(500);

    const row = page.locator('table tbody tr').filter({ hasText: DEPT_CODE.toUpperCase() });
    await row.getByRole('button', { name: /edit/i }).click();

    await expect(page).toHaveURL(/\/departments\/\d+\/edit/);
    const nameInput = page.getByLabel(/department name/i);
    await nameInput.clear();
    await nameInput.fill('E2E Updated Department');
    await page.getByRole('button', { name: /save changes/i }).click();
    await expect(page.locator('text=/department updated/i')).toBeVisible({ timeout: 5000 });
  });

  test('cannot delete department with active employees', async ({ page }) => {
    await page.goto('/departments');
    await page.waitForLoadState('networkidle');

    // HR has employees
    const row = page.locator('table tbody tr').filter({ hasText: 'HR' });
    await row.getByRole('button', { name: /delete/i }).click();

    // Confirm dialog
    await page.getByRole('button', { name: /confirm/i }).click();
    await expect(page.locator('text=/cannot delete/i')).toBeVisible({ timeout: 5000 });
  });

  test('admin can delete empty department', async ({ page }) => {
    await page.goto('/departments');
    await page.waitForLoadState('networkidle');
    await page.getByPlaceholder(/search/i).fill('E2E Updated');
    await page.waitForTimeout(500);

    const row = page.locator('table tbody tr').filter({ hasText: 'E2E Updated' });
    await row.getByRole('button', { name: /delete/i }).click();
    await page.getByRole('button', { name: /confirm/i }).click();
    await expect(page.locator('text=/department deleted/i')).toBeVisible({ timeout: 5000 });
  });

  test('manager can view departments but not create', async ({ page }) => {
    await page.getByRole('button', { name: /logout/i }).first().click();
    await page.waitForURL('**/login');

    const lp = new LoginPage(page);
    await lp.loginAndWaitForDashboard(MANAGER.email, MANAGER.password);

    await page.goto('/departments');
    await page.waitForLoadState('networkidle');
    await expect(page.locator('table')).toBeVisible();
    // Add Department button should not be present for manager
    await expect(page.getByRole('button', { name: /add department/i })).not.toBeVisible();
  });

  test('employee cannot access departments', async ({ page }) => {
    await page.getByRole('button', { name: /logout/i }).first().click();
    await page.waitForURL('**/login');

    const lp = new LoginPage(page);
    await lp.loginAndWaitForDashboard(EMPLOYEE.email, EMPLOYEE.password);

    await page.goto('/departments');
    await expect(page).toHaveURL(/\/unauthorized/);
  });
});
