export class UsersPage {
  constructor(page) {
    this.page      = page;
    this.addButton = page.getByRole('button', { name: /add user/i });
    this.searchBox = page.getByPlaceholder(/search name, email/i);
    this.table     = page.locator('table');
  }

  async goto() {
    await this.page.goto('/users');
    await this.page.waitForLoadState('networkidle');
  }

  async search(term) {
    await this.searchBox.fill(term);
    await this.page.waitForTimeout(500); // debounce
    await this.page.waitForLoadState('networkidle');
  }

  async clickAddUser() {
    await this.addButton.click();
    await this.page.waitForURL('**/users/new');
  }

  async getRowCount() {
    return this.page.locator('table tbody tr').count();
  }

  async getRowByEmail(email) {
    return this.page.locator('table tbody tr').filter({ hasText: email });
  }

  async clickViewForUser(email) {
    const row = await this.getRowByEmail(email);
    await row.getByRole('button', { name: /view/i }).click();
  }

  async clickEditForUser(email) {
    const row = await this.getRowByEmail(email);
    await row.getByRole('button', { name: /edit/i }).click();
  }

  async clickDeleteForUser(email) {
    const row = await this.getRowByEmail(email);
    await row.getByRole('button', { name: /delete/i }).click();
  }
}
