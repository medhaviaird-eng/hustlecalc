import { test, expect } from '@playwright/test';

test.describe('All Tools Page', () => {
  test('loads and shows all calculator categories', async ({ page }) => {
    await page.goto('/tools');

    // Check page heading
    await expect(page.getByRole('heading', { name: /Every Tool in One Place/i })).toBeVisible();

    // Check all categories are present
    const categories = [
      'FIRE & Retirement',
      'Income & Freelance',
      'Debt & Loans',
      'Investments & Risk',
      'Special Tools',
    ];

    for (const category of categories) {
      await expect(page.getByRole('heading', { name: category })).toBeVisible();
    }
  });

  test('tool links navigate correctly', async ({ page }) => {
    await page.goto('/tools');

    // Click on FIRE Calculator
    await page.getByRole('link', { name: /FIRE Calculator/i }).click();
    await expect(page).toHaveURL(/\/tools\/fire-calculator/);
  });
});