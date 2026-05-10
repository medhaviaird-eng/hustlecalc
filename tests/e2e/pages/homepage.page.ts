import { Page, Locator, expect } from '@playwright/test';
import { BasePage } from './base.page';

export class HomepagePage extends BasePage {
  readonly heroHeading: Locator;
  readonly heroSubheading: Locator;
  readonly categoryCards: Locator;
  readonly exploreByCategoryHeading: Locator;

  constructor(page: Page) {
    super(page);
    this.heroHeading = page.getByRole('heading', { name: /Know your numbers/i });
    this.heroSubheading = page.getByText(/calculate.*free/i);
    this.categoryCards = page.locator('a[href^="/tools"]').first();
    this.exploreByCategoryHeading = page.getByRole('heading', { name: /Explore by category/i });
  }

  async goto() {
    await this.page.goto('/');
  }

  async expectLoaded() {
    await expect(this.heroHeading).toBeVisible();
    await expect(this.exploreByCategoryHeading).toBeVisible();
  }

  async clickCategory(categoryName: string) {
    await this.page.locator(`a[href="/tools/${categoryName.toLowerCase()}"]`).first().click();
  }
}
