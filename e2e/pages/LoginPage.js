export class LoginPage {
  constructor(page) {
    this.page         = page;
    this.emailInput   = page.getByLabel(/email/i);
    this.passwordInput= page.getByLabel(/password/i);
    this.submitButton = page.getByRole('button', { name: /sign in/i });
    this.errorMsg     = page.locator('.text-red-500');
  }

  async goto() {
    await this.page.goto('/login');
    await this.page.waitForLoadState('networkidle');
  }

  async login(email, password) {
    await this.emailInput.fill(email);
    await this.passwordInput.fill(password);
    await this.submitButton.click();
  }

  async loginAndWaitForDashboard(email, password) {
    await this.login(email, password);
    await this.page.waitForURL('**/dashboard', { timeout: 10_000 });
  }
}
