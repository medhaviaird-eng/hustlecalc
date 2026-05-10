import { test, expect } from '@playwright/test';

test.describe('UK Capital Gains Loss Carryforward Calculator', () => {
  test('page loads correctly', async ({ page }) => {
    await page.goto('/tools/uk/capital-gains-loss-carryforward-calculator');

    await expect(page.locator('h1')).toBeVisible();
    await expect(page.locator('h1')).toContainText(/Capital Gains.*Loss.*Carryforward/i);

    await expect(page).toHaveTitle(/Capital Gains.*Loss.*Carryforward/);

    await expect(page.locator('text=United Kingdom')).toBeVisible();

    await expect(page.getByRole('heading', { name: /Frequently Asked Questions/i })).toBeVisible();
  });

  test('calculator renders', async ({ page }) => {
    await page.goto('/tools/uk/capital-gains-loss-carryforward-calculator');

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

    await page.goto('/tools/uk/capital-gains-loss-carryforward-calculator');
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
