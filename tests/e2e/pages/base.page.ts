import { Page, Locator, expect } from '@playwright/test';

export class BasePage {
  readonly page: Page;
  readonly header: Locator;
  readonly footer: Locator;

  constructor(page: Page) {
    this.page = page;
    this.header = page.locator('header');
    this.footer = page.locator('footer');
  }

  async goto(path: string) {
    await this.page.goto(path);
  }

  async getTitle(): Promise<string> {
    return this.page.title();
  }
}

export class CalculatorPage extends BasePage {
  readonly calculatorContainer: Locator;
  readonly submitButton: Locator;
  readonly resultsSection: Locator;

  constructor(page: Page) {
    super(page);
    this.calculatorContainer = page.locator('main');
    this.submitButton = page.getByRole('button', { name: /calculate|submit|check/i }).first();
    this.resultsSection = page.locator('[class*="result"], [data-testid*="result"]');
  }

  async fillInput(label: string, value: string | number) {
    const input = this.page.getByLabel(label, { exact: false })
      .or(this.page.locator(`input[name="${label.toLowerCase().replace(/\s+/g, '-')}"]`))
      .or(this.page.locator(`input[placeholder*="${label}"]`))
      .first();
    await input.fill(String(value));
  }

  async expectResults() {
    await expect(this.resultsSection).toBeVisible();
  }
}
