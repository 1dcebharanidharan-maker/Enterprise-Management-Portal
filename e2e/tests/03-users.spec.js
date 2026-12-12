import { test, expect } from '@playwright/test';
import { LoginPage }    from '../pages/LoginPage.js';
import { UsersPage }    from '../pages/UsersPage.js';
import { UserFormPage } from '../pages/UserFormPage.js';
import { ADMIN, EMPLOYEE } from '../fixtures/users.js';

// Shared state: track the email of the user created in this test run
let createdUserEmail = `e2e.${Date.now()}@enterprise.com`;

test.describe('User Management', () => {

  test.beforeEach(async ({ page }) => {
    const lp = new LoginPage(page);
    await lp.goto();
    await lp.loginAndWaitForDashboard(ADMIN.email, ADMIN.password);
  });

  // ── List ──────────────────────────────────────────────────────────────────
  test('user list page loads with table', async ({ page }) => {
    const up = new UsersPage(page);
    await up.goto();
    await expect(page.locator('table')).toBeVisible();
    const rows = await up.getRowCount();
    expect(rows).toBeGreaterThanOrEqual(1);
  });

  test('user list shows seeded admin', async ({ page }) => {
    const up = new UsersPage(page);
    await up.goto();
    await expect(page.locator('table').getByText('admin@enterprise.com')).toBeVisible();
  });

  test('search filters users by name', async ({ page }) => {
    const up = new UsersPage(page);
    await up.goto();
    await up.search('alice');
    await expect(page.locator('table').getByText('alice@enterprise.com')).toBeVisible();
    // Other users should be filtered out
    const rows = await up.getRowCount();
    expect(rows).toBeLessThanOrEqual(3);
  });

  test('search with no results shows empty state', async ({ page }) => {
    const up = new UsersPage(page);
    await up.goto();
    await up.search('xyznonexistentuserxyz');
    await expect(page.locator('text=/no users found|no records/i')).toBeVisible({ timeout: 5000 });
  });

  test('pagination controls are visible', async ({ page }) => {
    const up = new UsersPage(page);
    await up.goto();
    await expect(page.locator('text=/showing/i')).toBeVisible();
  });

  // ── Create ────────────────────────────────────────────────────────────────
  test('admin can navigate to Add User form', async ({ page }) => {
    const up = new UsersPage(page);
    await up.goto();
    await up.clickAddUser();
    await expect(page).toHaveURL(/\/users\/new/);
    await expect(page.getByRole('heading', { name: /add new user/i })).toBeVisible();
  });

  test('add user form shows validation errors on empty submit', async ({ page }) => {
    await page.goto('/users/new');
    await page.waitForLoadState('networkidle');
    await page.getByRole('button', { name: /create user/i }).click();
    await expect(page.locator('.text-red-500').first()).toBeVisible();
  });

  test('admin can create a new user', async ({ page }) => {
    await page.goto('/users/new');
    await page.waitForLoadState('networkidle');

    const ufp = new UserFormPage(page);
    await ufp.fillAndSubmit({
      name:     'E2E Created User',
      email:    createdUserEmail,
      password: 'TestPass@123',
    });

    // Should redirect to /users after creation
    await expect(page).toHaveURL(/\/users/, { timeout: 8000 });

    // Toast success message
    await expect(page.locator('text=/user created/i')).toBeVisible({ timeout: 5000 });
  });

  test('created user appears in user list', async ({ page }) => {
    const up = new UsersPage(page);
    await up.goto();
    await up.search(createdUserEmail);
    await expect(page.locator('table').getByText(createdUserEmail)).toBeVisible({ timeout: 8000 });
  });

  // ── Read ─────────────────────────────────────────────────────────────────
  test('user detail page shows correct information', async ({ page }) => {
    const up = new UsersPage(page);
    await up.goto();
    await up.search('admin@enterprise.com');
    await up.clickViewForUser('admin@enterprise.com');

    await expect(page).toHaveURL(/\/users\/\d+/);
    await expect(page.locator('text=System Admin')).toBeVisible();
    await expect(page.locator('text=EMP-00001')).toBeVisible();
  });

  // ── Update ────────────────────────────────────────────────────────────────
  test('admin can edit a user', async ({ page }) => {
    const up = new UsersPage(page);
    await up.goto();
    await up.search(createdUserEmail);
    await up.clickEditForUser(createdUserEmail);

    await expect(page).toHaveURL(/\/users\/\d+\/edit/);

    // Change the name
    const nameInput = page.getByLabel(/full name/i);
    await nameInput.clear();
    await nameInput.fill('E2E Updated User');

    await page.getByRole('button', { name: /save changes/i }).click();
    await expect(page.locator('text=/user updated/i')).toBeVisible({ timeout: 5000 });
  });

  // ── Status update ─────────────────────────────────────────────────────────
  test('admin can change user status', async ({ page }) => {
    const up = new UsersPage(page);
    await up.goto();
    await up.search(createdUserEmail);

    const row = await up.getRowByEmail(createdUserEmail);
    // Find the status badge or action
    await row.getByRole('button', { name: /edit/i }).click();
    await expect(page).toHaveURL(/\/users\/\d+\/edit/);

    // Status select
    await page.selectOption('select[id="status"]', 'inactive');
    await page.getByRole('button', { name: /save changes/i }).click();
    await expect(page.locator('text=/user updated/i')).toBeVisible({ timeout: 5000 });
  });

  // ── Delete & Restore ──────────────────────────────────────────────────────
  test('admin can soft-delete a user', async ({ page }) => {
    const up = new UsersPage(page);
    await up.goto();
    await up.search(createdUserEmail);
    await up.clickDeleteForUser(createdUserEmail);

    // Confirm dialog should appear
    await expect(page.locator('text=/confirm action/i')).toBeVisible({ timeout: 3000 });
    await page.getByRole('button', { name: /confirm/i }).click();

    await expect(page.locator('text=/user deleted/i')).toBeVisible({ timeout: 5000 });
  });

  // ── Access control ────────────────────────────────────────────────────────
  test('employee cannot access users list', async ({ page }) => {
    // Log out
    await page.getByRole('button', { name: /logout/i }).first().click();
    await page.waitForURL('**/login');

    // Log in as employee
    const lp = new LoginPage(page);
    await lp.loginAndWaitForDashboard(EMPLOYEE.email, EMPLOYEE.password);

    // Try to navigate to /users directly
    await page.goto('/users');
    await expect(page).toHaveURL(/\/unauthorized/);
  });
});
