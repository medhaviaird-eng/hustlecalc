import { test, expect } from '@playwright/test';

test.describe('UK Debt Payoff Calculator', () => {
  test('page loads correctly', async ({ page }) => {
    await page.goto('/tools/uk/debt-payoff-calculator');

    await expect(page.locator('h1')).toBeVisible();
    await expect(page.locator('h1')).toContainText(/Debt Payoff/i);

    await expect(page).toHaveTitle(/Debt Payoff/);

    await expect(page.locator('text=United Kingdom')).toBeVisible();

    await expect(page.getByRole('heading', { name: /Frequently Asked Questions/i })).toBeVisible();
  });

  test('calculator renders', async ({ page }) => {
    await page.goto('/tools/uk/debt-payoff-calculator');

    const calculatorSection = page.locator('main').locator('> div').first();
    await expect(calculatorSection).toBeVisible();
  });

  test('no critical console errors on page load', async ({ page }) => {
    const errors: string[] = [];
    page.on('console', (msg) => {
      if (msg.type() === 'error') {
        errors.push(msg.text());
      }
    });

    await page.goto('/tools/uk/debt-payoff-calculator');
    await page.waitForLoadState('networkidle');

    const criticalErrors = errors.filter(e =>
      !e.includes('favicon') &&
      !e.includes('404') &&
      !e.includes('Content Security Policy') &&
      !e.includes('fonts.googleapis.com') &&
      !e.includes('fonts.gstatic.com') &&
      !e.includes('MIME type') &&
      !e.includes('text/html') &&
      !e.includes('500 (Internal Server Error)')
    );

    expect(criticalErrors).toHaveLength(0);
  });
});
