import { test as base, Page } from '@playwright/test';
import { HomepagePage } from '../pages/homepage.page';
import { ToolsPage } from '../pages/tools.page';

/**
 * Custom fixtures for HustleCalc E2E tests.
 * Provides typed page objects for cleaner test code.
 */

interface HustleCalcPages {
  homepage: HomepagePage;
  tools: ToolsPage;
}

export const test = base.extend<HustleCalcPages>({
  homepage: async ({ page }, use) => {
    const homepagePage = new HomepagePage(page);
    await use(homepagePage);
  },
  tools: async ({ page }, use) => {
    const toolsPage = new ToolsPage(page);
    await use(toolsPage);
  },
});

export { expect } from '@playwright/test';
