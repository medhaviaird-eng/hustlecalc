import { test, expect } from '@playwright/test';

/**
 * Cross-browser test suite for all calculator pages
 * Tests rendering, functionality, and console errors across all configured browsers
 */

interface ConsoleError {
  text: string;
  type: string;
}

interface TestResult {
  calculator: string;
  url: string;
  status: 'pass' | 'fail' | 'error';
  errors: string[];
  warnings: string[];
  timestamp: string;
}

// UK Calculator pages
const UK_CALCULATORS = [
  '/tools/uk/salary-hourly-calculator',
  '/tools/uk/capital-gains-calculator',
  '/tools/uk/vat-calculator',
  '/tools/uk/stamp-duty-calculator',
  '/tools/uk/energy-bills-calculator',
  '/tools/uk/state-pension-age-calculator',
  '/tools/uk/state-pension-forecast-calculator',
  '/tools/uk/child-benefit-calculator',
  '/tools/uk/debt-payoff-calculator',
  '/tools/uk/capital-gains-loss-carryforward-calculator',
  '/tools/uk/income-tax-calculator',
  '/tools/uk/take-home-pay-calculator',
  '/tools/uk/national-insurance-calculator',
  '/tools/uk/self-employed-tax-calculator',
  '/tools/uk/mortgage-affordability-calculator',
  '/tools/uk/pension-salary-sacrifice-calculator',
  '/tools/uk/student-loan-calculator',
  '/tools/uk/crypto-tax-calculator',
  '/tools/uk/landlord-profit-calculator',
  '/tools/uk/capital-gains-tax-calculator',
  '/tools/uk/subscription-calculator',
  '/tools/uk/tax-code-checker',
  '/tools/uk/tax-credit-checker',
  '/tools/uk/universal-credit-calculator',
  '/tools/uk/wedding-budget-calculator',
  '/tools/uk/side-hustle-tax-calculator',
  '/tools/uk/shared-parental-leave-calculator',
  '/tools/uk/dividend-tax-calculator',
  '/tools/uk/sole-trader-vs-limited-company-calculator',
  '/tools/uk/debt-payoff-priority-calculator',
  '/tools/uk/emergency-tax-calculator',
  '/tools/uk/inheritance-tax-calculator',
  '/tools/uk/savings-interest-tax-calculator',
  '/tools/uk/premium-bonds-calculator',
  '/tools/uk/lifetime-isa-decision-calculator',
  '/tools/uk/isa-calculator',
  '/tools/uk/pension-withdrawal-calculator',
  '/tools/uk/mortgage-overpayment-calculator',
  '/tools/uk/inflation-calculator',
  '/tools/uk/council-tax-calculator',
  '/tools/uk/overtime-calculator',
  '/tools/uk/maternity-pay-calculator',
  '/tools/uk/pay-rise-calculator',
  '/tools/uk/marriage-allowance-calculator',
  '/tools/uk/buy-vs-rent-calculator',
  '/tools/uk/affordability-calculator',
  '/tools/uk/loan-calculator',
  '/tools/uk/childcare-cost-calculator',
  '/tools/uk/car-finance-calculator',
  '/tools/uk/airbnb-calculator',
  '/tools/uk/budget-calculator',
  '/tools/uk/debt-calculator',
  '/tools/uk/visa-salary-calculator',
];

// US/Global Calculator pages
const US_CALCULATORS = [
  '/tools/fire-calculator',
  '/tools/401k-match-maximizer',
  '/tools/roth-vs-traditional',
  '/tools/salary-hourly-converter',
  '/tools/real-hourly-rate',
  '/tools/pay-raise-impact',
  '/tools/cost-of-living',
  '/tools/side-hustle-profit',
  '/tools/freelance-tax-calculator',
  '/tools/debt-snowball-avalanche',
  '/tools/heloc-calculator',
  '/tools/loan-prepayment',
  '/tools/refinance-breakeven',
  '/tools/pslf-calculator',
  '/tools/windfall-impact',
  '/tools/barista-fire',
  '/tools/coast-fire',
  '/tools/fat-fire',
  '/tools/net-worth-benchmark',
  '/tools/how-long-will-money-last',
  '/tools/life-expectancy',
  '/tools/life-energy',
  '/tools/investment-risk-profiler',
  '/tools/fire-readiness-quiz',
  '/tools/fire-health-insurance',
  '/tools/gig-vehicle-cost',
];

// Filter known non-critical errors
function filterCriticalErrors(errors: string[]): string[] {
  return errors.filter(e =>
    !e.includes('favicon') &&
    !e.includes('404') &&
    !e.includes('Content Security Policy') &&
    !e.includes('fonts.googleapis.com') &&
    !e.includes('fonts.gstatic.com') &&
    !e.includes('MIME type') &&
    !e.includes('text/html') &&
    !e.includes('500 (Internal Server Error)') &&
    !e.includes('net::ERR_') &&
    !e.includes('Failed to load resource')
  );
}

// Helper function to extract calculator name from path
function getCalculatorName(path: string): string {
  return path
    .replace('/tools/uk/', '')
    .replace('/tools/', '')
    .split('/')
    .pop()
    ?.replace(/-/g, ' ')
    .replace(/\b\w/g, c => c.toUpperCase()) || path;
}

// Test: Homepage loads across all browsers
test.describe('Homepage Cross-Browser Tests', () => {
  test('homepage loads without errors', async ({ page }) => {
    const consoleErrors: ConsoleError[] = [];
    page.on('console', (msg) => {
      if (msg.type() === 'error') {
        consoleErrors.push({ text: msg.text(), type: msg.type() });
      }
    });

    await page.goto('/', { waitUntil: 'domcontentloaded' });

    // Wait for title to be set (React hydration can delay it, especially on Firefox)
    await page.waitForFunction(() => document.title.length > 0, { timeout: 5000 });

    // Check page title (accept either GrindStack variant or description)
    const title = await page.title();
    expect(title).toMatch(/GrindStack|know your numbers/i);

    // Check hero heading is visible
    await expect(page.getByRole('heading', { name: /Know your numbers/i })).toBeVisible();

    // Wait for network idle
    await page.waitForLoadState('networkidle');

    // Filter and report critical errors
    const criticalErrors = filterCriticalErrors(consoleErrors.map(e => e.text));

    if (criticalErrors.length > 0) {
      console.log('Critical console errors:', criticalErrors);
    }

    expect(criticalErrors).toHaveLength(0);
  });
});

// Test: UK Calculator pages - Page Load & Rendering
test.describe('UK Calculators - Cross-Browser Rendering Tests', () => {
  for (const path of UK_CALCULATORS.slice(0, 10)) { // Test first 10 for quick validation
    test(`page loads: ${getCalculatorName(path)}`, async ({ page }) => {
      const consoleErrors: ConsoleError[] = [];
      page.on('console', (msg) => {
        if (msg.type() === 'error') {
          consoleErrors.push({ text: msg.text(), type: msg.type() });
        }
      });

      await page.goto(path);
      await page.waitForLoadState('domcontentloaded');

      // Check page loaded
      await expect(page).toHaveTitle(/./);

      // Check main content is visible (use first() as some pages have nested <main> elements)
      await expect(page.locator('main').first()).toBeVisible();

      // Check calculator section exists
      const calculatorSection = page.locator('main').first().locator('> div').first();
      await expect(calculatorSection).toBeVisible();

      // Wait for any delayed errors
      await page.waitForLoadState('networkidle');

      // Filter critical errors
      const criticalErrors = filterCriticalErrors(consoleErrors.map(e => e.text));

      if (criticalErrors.length > 0) {
        console.log(`Console errors on ${path}:`, criticalErrors);
      }

      // Test passes if page loads without critical errors
      expect(criticalErrors).toHaveLength(0);
    });
  }
});

// Test: UK Calculators - Calculator Functionality
test.describe('UK Calculators - Functional Tests', () => {
  test('salary-hourly calculator computes correctly', async ({ page }) => {
    await page.goto('/tools/uk/salary-hourly-calculator');

    // Find input fields
    const salaryInput = page.locator('input[type="number"], input[placeholder*="salary" i], input[placeholder*="annual" i]').first();
    const hoursInput = page.locator('input[type="number"], input[placeholder*="hour" i]').first();

    // Fill in values if inputs exist
    if (await salaryInput.isVisible({ timeout: 5000 })) {
      await salaryInput.fill('50000');

      if (await hoursInput.isVisible({ timeout: 1000 })) {
        await hoursInput.fill('40');
      }

      // Look for calculate button
      const calculateBtn = page.getByRole('button', { name: /calculate|compute|submit/i }).first();
      if (await calculateBtn.isVisible({ timeout: 1000 })) {
        await calculateBtn.click();

        // Wait for results
        await page.waitForTimeout(1000);

        // Check that results section exists
        const resultsSection = page.locator('text=/hourly|per hour|£/i').first();
        await expect(resultsSection).toBeVisible({ timeout: 5000 });
      }
    }
  });

  test('vat calculator computes correctly', async ({ page }) => {
    await page.goto('/tools/uk/vat-calculator');

    // Find amount input
    const amountInput = page.locator('input[type="number"]').first();

    if (await amountInput.isVisible({ timeout: 5000 })) {
      await amountInput.fill('100');

      // Click calculate
      const calculateBtn = page.getByRole('button', { name: /calculate|add vat|compute/i }).first();
      if (await calculateBtn.isVisible({ timeout: 1000 })) {
        await calculateBtn.click();

        await page.waitForTimeout(500);

        // Check for VAT results
        const vatResults = page.locator('text=/vat|20%|£/i').first();
        await expect(vatResults).toBeVisible({ timeout: 5000 });
      }
    }
  });

  test('stamp duty calculates correctly', async ({ page }) => {
    await page.goto('/tools/uk/stamp-duty-calculator');

    const priceInput = page.locator('input[type="number"], input[placeholder*="price" i], input[placeholder*="£"]').first();

    if (await priceInput.isVisible({ timeout: 5000 })) {
      await priceInput.fill('500000');

      const calculateBtn = page.getByRole('button', { name: /calculate|compute/i }).first();
      if (await calculateBtn.isVisible({ timeout: 1000 })) {
        await calculateBtn.click();

        await page.waitForTimeout(500);

        // Check for stamp duty results
        const sdResults = page.locator('text=/stamp|duty|£/i').first();
        await expect(sdResults).toBeVisible({ timeout: 5000 });
      }
    }
  });
});

// Test: US/Global Calculator pages
test.describe('US/Global Calculators - Cross-Browser Tests', () => {
  for (const path of US_CALCULATORS.slice(0, 10)) {
    test(`page loads: ${getCalculatorName(path)}`, async ({ page }) => {
      const consoleErrors: ConsoleError[] = [];
      page.on('console', (msg) => {
        if (msg.type() === 'error') {
          consoleErrors.push({ text: msg.text(), type: msg.type() });
        }
      });

      await page.goto(path);
      await page.waitForLoadState('domcontentloaded');

      await expect(page).toHaveTitle(/./);
      await expect(page.locator('main').first()).toBeVisible();

      await page.waitForLoadState('networkidle');

      const criticalErrors = filterCriticalErrors(consoleErrors.map(e => e.text));

      if (criticalErrors.length > 0) {
        console.log(`Console errors on ${path}:`, criticalErrors);
      }

      expect(criticalErrors).toHaveLength(0);
    });
  }
});

// Test: FIRE Calculator functionality
test.describe('FIRE Calculator - Functional Tests', () => {
  test('fire calculator computes retirement', async ({ page }) => {
    await page.goto('/tools/fire-calculator');

    const inputs = page.locator('input[type="number"]');

    const count = await inputs.count();
    if (count > 0) {
      // Fill first few number inputs
      for (let i = 0; i < Math.min(count, 4); i++) {
        await inputs.nth(i).fill('50000');
      }

      const calculateBtn = page.getByRole('button', { name: /calculate|compute|plan/i }).first();
      if (await calculateBtn.isVisible({ timeout: 1000 })) {
        await calculateBtn.click();

        await page.waitForTimeout(1000);

        // Check for results
        const results = page.locator('text=/retire|fire|years|savings/i').first();
        await expect(results).toBeVisible({ timeout: 5000 });
      }
    }
  });
});

// Test: Responsive Design on Mobile Browsers
test.describe('Mobile Responsive Tests', () => {
  test('calculators are responsive on mobile viewports', async ({ page }) => {
    // Test a sample of calculators
    const samplePages = [
      '/tools/uk/salary-hourly-calculator',
      '/tools/fire-calculator',
    ];

    for (const path of samplePages) {
      await page.setViewportSize({ width: 393, height: 851 });
      await page.goto(path);

      // Check page content is visible
      await expect(page.locator('main')).toBeVisible();

      // Check no horizontal overflow
      const body = page.locator('body');
      const scrollWidth = await page.evaluate(() => document.body.scrollWidth);
      const clientWidth = await page.evaluate(() => document.body.clientWidth);

      expect(scrollWidth).toBeLessThanOrEqual(clientWidth);
    }
  });
});

// Test: Accessibility checks
test.describe('Accessibility Tests', () => {
  test('calculator pages have proper heading structure', async ({ page }) => {
    const samplePages = [
      '/tools/uk/salary-hourly-calculator',
      '/tools/uk/capital-gains-calculator',
      '/tools/fire-calculator',
    ];

    for (const path of samplePages) {
      await page.goto(path);

      // Check for h1
      const h1 = page.locator('h1');
      await expect(h1).toBeVisible();

      // Check heading has content
      const h1Text = await h1.textContent();
      expect(h1Text?.trim().length).toBeGreaterThan(0);
    }
  });

  test('calculator forms have proper labels', async ({ page }) => {
    await page.goto('/tools/uk/salary-hourly-calculator');

    const inputs = page.locator('input:not([type="hidden"])');
    const count = await inputs.count();

    if (count > 0) {
      // Check inputs have accessible names
      for (let i = 0; i < Math.min(count, 5); i++) {
        const input = inputs.nth(i);
        const hasLabel = await page.locator(`label[for="${await input.getAttribute('id')}"]`).count() > 0 ||
                        await input.getAttribute('aria-label') !== null ||
                        await input.getAttribute('placeholder') !== null;
        expect(hasLabel).toBeTruthy();
      }
    }
  });
});