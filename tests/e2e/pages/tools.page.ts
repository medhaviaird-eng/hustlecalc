import { Page, Locator, expect } from '@playwright/test';
import { BasePage } from './base.page';

export class ToolsPage extends BasePage {
  readonly heading: Locator;
  readonly categoryHeadings: Locator;
  readonly toolLinks: Locator;

  readonly CATEGORIES = [
    'FIRE & Retirement',
    'Income & Freelance',
    'Debt & Loans',
    'Investments & Risk',
    'Special Tools',
  ] as const;

  constructor(page: Page) {
    super(page);
    this.heading = page.getByRole('heading', { name: /Every Tool in One Place/i });
    this.categoryHeadings = page.getByRole('heading', { name: /FIRE & Retirement|Income & Freelance|Debt & Loans|Investments & Risk|Special Tools/i });
    this.toolLinks = page.locator('a[href^="/tools/"]');
  }

  async goto() {
    await this.page.goto('/tools');
  }

  async expectLoaded() {
    await expect(this.heading).toBeVisible();
    for (const category of this.CATEGORIES) {
      await expect(this.page.getByRole('heading', { name: category })).toBeVisible();
    }
  }

  async clickTool(toolName: string) {
    await this.page.getByRole('link', { name: new RegExp(toolName, 'i') }).click();
  }
}
