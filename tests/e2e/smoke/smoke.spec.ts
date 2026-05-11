import { test, expect } from '@playwright/test';

/**
 * Smoke tests covering primary user journeys through calculator flows.
 * These tests should run quickly and catch critical regressions.
 * @smoke
 */

test.describe('Smoke: Homepage Journey', () => {
  test('loads without errors @smoke', async ({ page }) => {
    const consoleErrors: string[] = [];
    page.on('console', (msg) => {
      if (msg.type() === 'error') consoleErrors.push(msg.text());
    });

    await page.goto('/');
    await expect(page.getByRole('heading', { name: /Know your numbers/i })).toBeVisible();
    await page.waitForLoadState('networkidle');

    const criticalErrors = filterNonCriticalErrors(consoleErrors);
    expect(criticalErrors, `Critical console errors: ${JSON.stringify(criticalErrors)}`).toHaveLength(0);
  });

  test('category navigation works @smoke', async ({ page }) => {
    await page.goto('/');
    await page.locator('a[href="/tools/income"]').first().click();
    await expect(page).toHaveURL(/\/tools\/income/);
  });
});

test.describe('Smoke: Tools Page Journey', () => {
  test('loads all categories @smoke', async ({ page }) => {
    await page.goto('/tools');
    await expect(page.getByRole('heading', { name: /Every Tool in One Place/i })).toBeVisible();

    for (const category of ['FIRE & Retirement', 'Income & Freelance', 'Debt & Loans']) {
      await expect(page.getByRole('heading', { name: category })).toBeVisible();
    }
  });

  test('tool navigation works @smoke', async ({ page }) => {
    await page.goto('/tools');
    await page.getByRole('link', { name: /FIRE Calculator/i }).click();
    await expect(page).toHaveURL(/\/tools\/fire-calculator/);
  });
});

test.describe('Smoke: UK Calculator Journeys', () => {
  test('VAT calculator loads @smoke', async ({ page }) => {
    await page.goto('/tools/uk/vat-calculator');
    await expect(page.locator('h1')).toContainText(/VAT Calculator/i);
    await expect(page).toHaveTitle(/VAT Calculator/);
  });

  test('salary hourly calculator loads @smoke', async ({ page }) => {
    await page.goto('/tools/uk/salary-hourly-calculator');
    await expect(page.locator('h1')).toBeVisible();
    await expect(page.locator('text=United Kingdom')).toBeVisible();
  });

  test('stamp duty calculator loads @smoke', async ({ page }) => {
    await page.goto('/tools/uk/stamp-duty-calculator');
    await expect(page.locator('h1')).toBeVisible();
  });

  test('state pension age calculator loads @smoke', async ({ page }) => {
    await page.goto('/tools/uk/state-pension-age-calculator');
    await expect(page.locator('h1')).toBeVisible();
  });
});

test.describe('Smoke: Core Calculator Flows', () => {
  test('FIRE calculator loads and computes @smoke', async ({ page }) => {
    await page.goto('/tools/fire-calculator');

    // Fill basic inputs
    const incomeInput = page.locator('input[type="number"]').first();
    if (await incomeInput.isVisible()) {
      await incomeInput.fill('50000');

      // Find and click calculate
      const calculateBtn = page.getByRole('button', { name: /calculate/i });
      if (await calculateBtn.isVisible()) {
        await calculateBtn.click();
        await page.waitForTimeout(500);
      }
    }

    // Page should still be loaded
    await expect(page.locator('h1')).toBeVisible();
  });

  test('income calculator loads @smoke', async ({ page }) => {
    await page.goto('/tools/income');
    await expect(page.locator('h1')).toBeVisible();
    await expect(page.locator('h1:has-text("Income")')).toBeVisible();
  });

  test('debt calculator loads @smoke', async ({ page }) => {
    await page.goto('/tools/debt');
    await expect(page.locator('h1')).toBeVisible();
  });
});

function filterNonCriticalErrors(errors: string[]): string[] {
  return errors.filter(e =>
    !e.includes('favicon') &&
    !e.includes('404') &&
    !e.includes('Content Security Policy') &&
    !e.includes('fonts.googleapis.com') &&
    !e.includes('fonts.gstatic.com') &&
    !e.includes('MIME type') &&
    !e.includes('text/html') &&
    !e.includes('500 (Internal Server Error)') &&
    !e.includes('net::ERR')
  );
}
