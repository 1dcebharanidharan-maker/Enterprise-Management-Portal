export class DashboardPage {
  constructor(page) {
    this.page = page;
  }

  async goto() {
    await this.page.goto('/dashboard');
    await this.page.waitForLoadState('networkidle');
  }

  statCard(label) {
    return this.page.locator('.card').filter({ hasText: label });
  }

  async getTotalUsers() {
    const card = this.statCard('Total Users');
    const text = await card.locator('p.text-2xl').textContent();
    return parseInt(text, 10);
  }

  async isChartVisible(title) {
    return this.page.locator('h2').filter({ hasText: title }).isVisible();
  }
}
