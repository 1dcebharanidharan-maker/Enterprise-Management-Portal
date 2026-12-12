export class UserFormPage {
  constructor(page) {
    this.page           = page;
    this.nameInput      = page.getByLabel(/full name/i);
    this.emailInput     = page.getByLabel(/email address/i);
    this.phoneInput     = page.getByLabel(/phone/i);
    this.passwordInput  = page.getByLabel(/^password/i);
    this.confirmInput   = page.getByLabel(/confirm password/i);
    this.submitButton   = page.getByRole('button', { name: /create user|save changes/i });
  }

  async fillCreate({ name, email, phone, password }) {
    await this.nameInput.fill(name);
    await this.emailInput.fill(email);
    if (phone) await this.phoneInput.fill(phone);
    await this.passwordInput.fill(password);
    await this.confirmInput.fill(password);
  }

  async submit() {
    await this.submitButton.click();
  }

  async fillAndSubmit(data) {
    await this.fillCreate(data);
    await this.submit();
  }
}
