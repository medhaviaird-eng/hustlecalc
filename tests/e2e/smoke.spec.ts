import { test, expect } from '@playwright/test';

/**
 * Smoke tests for critical user paths:
 * 1. Calculator input submission
 * 2. Result generation
 * 3. Share/export functionality
 *
 * These tests run on every PR and merge to main.
 */
test.describe('Smoke Tests - Critical Paths', () => {
  test.setTimeout(60_000);

  test('VAT Calculator: page loads and shows results', async ({ page }) => {
    const consoleErrors: string[] = [];
    page.on('console', (msg) => {
      if (msg.type() === 'error') {
        consoleErrors.push(msg.text());
      }
    });

    await page.goto('/tools/uk/vat-calculator');
    await page.waitForLoadState('domcontentloaded');
    await page.waitForTimeout(1000);

    // Verify page structure
    await expect(page.locator('h1')).toContainText('UK VAT Calculator');

    // Find the amount input by looking for an input inside the calculator
    const amountInput = page.locator('main input[type="text"]').first();
    await expect(amountInput).toBeVisible({ timeout: 5000 });

    // Verify result card exists (GBP formatted text)
    const resultCard = page.getByText(/£[0-9]/).first();
    await expect(resultCard).toBeVisible({ timeout: 5000 });

    // Check for critical console errors
    const criticalErrors = consoleErrors.filter(e =>
      !e.includes('favicon') &&
      !e.includes('fonts.googleapis.com')
    );
    expect(criticalErrors).toHaveLength(0);
  });

  test('VAT Calculator: export to CSV - button is visible', async ({ page }) => {
    await page.goto('/tools/uk/vat-calculator');
    await page.waitForLoadState('domcontentloaded');
    await page.waitForTimeout(1000);

    // Find CSV export button
    const exportButton = page.locator('button:has-text("CSV")').first();
    await expect(exportButton).toBeVisible({ timeout: 5000 });
  });

  test('VAT Calculator: quick copy section exists', async ({ page }) => {
    await page.goto('/tools/uk/vat-calculator');
    await page.waitForLoadState('domcontentloaded');
    await page.waitForTimeout(1000);

    // Find quick copy section by label
    const quickCopySection = page.getByText(/Quick Copy/i);
    await expect(quickCopySection).toBeVisible({ timeout: 5000 });
  });

  test('Homepage: page loads with critical elements', async ({ page }) => {
    await page.goto('/');

    // Verify page loads
    await expect(page).toHaveTitle(/GrindStack|Know your numbers/i);

    // Verify hero section
    await expect(page.getByRole('heading', { name: /Know your numbers/i })).toBeVisible();

    // Verify the categories section exists (proves page is functional)
    await expect(page.getByRole('heading', { name: /Explore by category/i })).toBeVisible();
  });

  test('Tools page: calculator links work', async ({ page }) => {
    await page.goto('/tools');

    // Click on FIRE Calculator link
    const fireLink = page.getByRole('link', { name: /FIRE Calculator/i });
    await expect(fireLink).toBeVisible();

    await fireLink.click();
    await expect(page).toHaveURL(/\/tools\/fire-calculator/);
  });

  test('Stamp Duty Calculator: page loads correctly', async ({ page }) => {
    await page.goto('/tools/uk/stamp-duty-calculator');
    await page.waitForLoadState('domcontentloaded');
    await page.waitForTimeout(1000);

    // Verify page structure
    await expect(page.locator('h1')).toContainText('Stamp Duty');

    // Verify calculator section exists
    const calculatorSection = page.locator('main').locator('> div').first();
    await expect(calculatorSection).toBeVisible();
  });
});
