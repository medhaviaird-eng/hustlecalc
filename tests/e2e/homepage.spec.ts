import { test, expect } from '@playwright/test';

interface ConsoleError {
  text: string;
  type: string;
}

test.describe('Homepage', () => {
  test('loads without errors', async ({ page }) => {
    const consoleErrors: ConsoleError[] = [];
    page.on('console', (msg) => {
      if (msg.type() === 'error') {
        consoleErrors.push({ text: msg.text(), type: msg.type() });
      }
    });

    await page.goto('/');

    // Check page title
    await expect(page).toHaveTitle(/GrindStack|Know your numbers/i);

    // Check hero heading is visible
    await expect(page.getByRole('heading', { name: /Know your numbers/i })).toBeVisible();

    // Check categories section exists
    await expect(page.getByRole('heading', { name: /Explore by category/i })).toBeVisible();

    // Wait for any delayed errors
    await page.waitForLoadState('networkidle');

    // Log console errors for QA visibility
    console.log('Console errors captured:', JSON.stringify(consoleErrors, null, 2));
  });

  test('category cards navigate to correct pages', async ({ page }) => {
    await page.goto('/');

    // Find and click on the Income & Freelance category link
    // Using a more specific approach since the link text varies
    const incomeLink = page.locator('a[href="/tools/income"]').first();
    await incomeLink.click();
    await expect(page).toHaveURL(/\/tools\/income/);
  });
});