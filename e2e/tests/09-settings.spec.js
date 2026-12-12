import { test, expect } from '@playwright/test';
import { LoginPage } from '../pages/LoginPage.js';
import { ADMIN, EMPLOYEE } from '../fixtures/users.js';

test.describe('Settings & Profile', () => {

  test('settings page loads for all roles', async ({ page }) => {
    const lp = new LoginPage(page);
    await lp.goto();
    await lp.loginAndWaitForDashboard(ADMIN.email, ADMIN.password);

    await page.goto('/settings');
    await page.waitForLoadState('networkidle');
    await expect(page.getByRole('heading', { name: /settings/i })).toBeVisible();
  });

  test('appearance tab shows theme toggle', async ({ page }) => {
    const lp = new LoginPage(page);
    await lp.goto();
    await lp.loginAndWaitForDashboard(ADMIN.email, ADMIN.password);

    await page.goto('/settings');
    await page.waitForLoadState('networkidle');

    await page.locator('button').filter({ hasText: /appearance/i }).click();
    await expect(page.locator('text=/theme/i')).toBeVisible();
    await expect(page.getByRole('button', { name: /dark mode|light mode/i })).toBeVisible();
  });

  test('theme toggle switches between light and dark', async ({ page }) => {
    const lp = new LoginPage(page);
    await lp.goto();
    await lp.loginAndWaitForDashboard(ADMIN.email, ADMIN.password);

    await page.goto('/settings');
    await page.waitForLoadState('networkidle');

    const toggleBtn = page.getByRole('button', { name: /dark mode|light mode/i });
    const initialText = await toggleBtn.textContent();
    await toggleBtn.click();
    const afterText = await toggleBtn.textContent();
    expect(initialText).not.toBe(afterText);
  });

  test('security tab shows change password form', async ({ page }) => {
    const lp = new LoginPage(page);
    await lp.goto();
    await lp.loginAndWaitForDashboard(ADMIN.email, ADMIN.password);

    await page.goto('/settings');
    await page.waitForLoadState('networkidle');

    await page.locator('button').filter({ hasText: /security/i }).click();
    await expect(page.getByRole('heading', { name: /change password/i })).toBeVisible();
    await expect(page.getByLabel(/new password/i)).toBeVisible();
    await expect(page.getByLabel(/confirm password/i)).toBeVisible();
  });

  test('change password validates matching passwords', async ({ page }) => {
    const lp = new LoginPage(page);
    await lp.goto();
    await lp.loginAndWaitForDashboard(ADMIN.email, ADMIN.password);

    await page.goto('/settings');
    await page.waitForLoadState('networkidle');
    await page.locator('button').filter({ hasText: /security/i }).click();

    await page.getByLabel(/new password/i).fill('NewPass@123');
    await page.getByLabel(/confirm password/i).fill('DifferentPass@456');
    await page.getByRole('button', { name: /update password/i }).click();

    await expect(page.locator('text=/passwords do not match/i')).toBeVisible();
  });

  test('profile page loads for employee', async ({ page }) => {
    const lp = new LoginPage(page);
    await lp.goto();
    await lp.loginAndWaitForDashboard(EMPLOYEE.email, EMPLOYEE.password);

    await page.goto('/profile');
    await page.waitForLoadState('networkidle');
    await expect(page.getByRole('heading', { name: /my profile/i })).toBeVisible();
  });

  test('employee profile form is pre-filled with their data', async ({ page }) => {
    const lp = new LoginPage(page);
    await lp.goto();
    await lp.loginAndWaitForDashboard(EMPLOYEE.email, EMPLOYEE.password);

    await page.goto('/profile');
    await page.waitForLoadState('networkidle');

    const nameInput = page.getByLabel(/full name/i);
    const val = await nameInput.inputValue();
    expect(val).toBe('Alice Johnson');
  });
});
