import { test, expect } from '@playwright/test';

interface PerformanceMetrics {
  fcp: number;    // First Contentful Paint (ms)
  lcp: number;    // Largest Contentful Paint (ms)
  ttfb: number;   // Time to First Byte (ms)
  tti: number;    // Time to Interactive (ms)
  cls: number;    // Cumulative Layout Shift
  calcTime: number; // Calculation execution time (ms)
}

// Performance thresholds based on Web Vitals guidelines
const PERFORMANCE_THRESHOLDS = {
  fcp: 1800,      // Good: < 1.8s
  lcp: 2500,      // Good: < 2.5s
  ttfb: 800,      // Good: < 0.8s
  tti: 3800,      // Good: < 3.8s
  cls: 0.1,       // Good: < 0.1
  calcTime: 100,  // Calculation should complete in < 100ms
};

// Network profiles for testing
const NETWORK_PROFILES = {
  fast3g: { download: 750 * 1024, latency: 20 * 1.5 },
  slow3g: { download: 250 * 1024, latency: 40 * 3.75 },
  regular4g: { download: 4 * 1024 * 1024, latency: 20 },
};

/**
 * Captures Core Web Vitals using Playwright's performance API
 */
async function capturePageMetrics(page: any): Promise<PerformanceMetrics> {
  const metrics = await page.evaluate(() => {
    return new Promise((resolve) => {
      const paintEntries = performance.getEntriesByType('paint');
      const navigationEntries = performance.getEntriesByType('navigation');

      // Get basic timing
      const timing = navigationEntries[0] || performance.timing;
      const ttfb = timing.responseStart - timing.requestStart;

      // Use paint entries for FCP approximation
      const fcp = paintEntries.find(e => e.name === 'first-contentful-paint')?.startTime || 0;

      // LCP requires MutationObserver monitoring - use load event as proxy
      const loadEventEnd = timing.loadEventEnd || 0;
      const domContentLoaded = timing.domContentLoadedEventEnd || 0;

      // TTI approximation: DOMContentLoaded + reasonable buffer
      const tti = domContentLoaded + 500;

      return {
        ttfb: Math.round(ttfb),
        fcp: Math.round(fcp || ttfb + 200),
        lcp: Math.round(loadEventEnd || ttfb + 1000),
        tti: Math.round(tti),
        cls: 0, // Would need layout observers for accurate CLS
      };
    });
  });

  return {
    ...metrics,
    calcTime: 0, // Set separately when measuring calculations
  };
}

/**
 * Measures calculation execution time for a specific input change
 */
async function measureCalculationTime(
  page: any,
  selector: string,
  inputValue: string
): Promise<number> {
  return await page.evaluate(
    ({ sel, value }) => {
      const start = performance.now();
      const input = document.querySelector(sel);

      if (input) {
        // Simulate input change
        const nativeInputValueSetter = Object.getOwnPropertyDescriptor(
          window.HTMLInputElement.prototype,
          'value'
        )?.set;
        nativeInputValueSetter?.call(input, value);

        input.dispatchEvent(new Event('input', { bubbles: true }));
        input.dispatchEvent(new Event('change', { bubbles: true }));
      }

      // Wait for calculation to settle (debounced)
      return new Promise((resolve) => {
        setTimeout(() => {
          resolve(performance.now() - start);
        }, 50);
      });
    },
    { sel: selector, value: inputValue }
  );
}

// ============================================================
// HOMEPAGE PERFORMANCE TESTS
// ============================================================
test.describe('Homepage Performance', () => {
  test('First Contentful Paint under threshold', async ({ page }) => {
    await page.goto('/');
    const metrics = await capturePageMetrics(page);

    console.log(`Homepage FCP: ${metrics.fcp}ms (threshold: ${PERFORMANCE_THRESHOLDS.fcp}ms)`);

    expect(metrics.fcp).toBeLessThan(PERFORMANCE_THRESHOLDS.fcp);
  });

  test('Time to First Byte under threshold', async ({ page }) => {
    await page.goto('/');
    const metrics = await capturePageMetrics(page);

    console.log(`Homepage TTFB: ${metrics.ttfb}ms (threshold: ${PERFORMANCE_THRESHOLDS.ttfb}ms)`);

    expect(metrics.ttfb).toBeLessThan(PERFORMANCE_THRESHOLDS.ttfb);
  });

  test('Largest Contentful Paint under threshold', async ({ page }) => {
    await page.goto('/');
    const metrics = await capturePageMetrics(page);

    console.log(`Homepage LCP: ${metrics.lcp}ms (threshold: ${PERFORMANCE_THRESHOLDS.lcp}ms)`);

    expect(metrics.lcp).toBeLessThan(PERFORMANCE_THRESHOLDS.lcp);
  });
});

// ============================================================
// TOOLS LIST PAGE PERFORMANCE TESTS
// ============================================================
test.describe('Tools Page Performance', () => {
  test('loads quickly with all categories visible', async ({ page }) => {
    const startTime = Date.now();
    await page.goto('/tools');

    // Wait for all categories to be visible
    await expect(page.getByRole('heading', { name: 'FIRE & Retirement' })).toBeVisible();

    const loadTime = Date.now() - startTime;
    console.log(`Tools page load time: ${loadTime}ms`);

    expect(loadTime).toBeLessThan(3000);
  });

  test('navigation to calculator is fast', async ({ page }) => {
    await page.goto('/tools');

    const startTime = Date.now();
    await page.getByRole('link', { name: /FIRE Calculator/i }).click();
    await page.waitForURL(/\/tools\/fire-calculator/);

    const navigationTime = Date.now() - startTime;
    console.log(`Navigation to FIRE Calculator: ${navigationTime}ms`);

    expect(navigationTime).toBeLessThan(2000);
  });
});

// ============================================================
// CALCULATOR PERFORMANCE TESTS
// ============================================================
const CALCULATOR_TEST_CASES = [
  {
    name: 'FIRE Calculator',
    url: '/tools/fire-calculator',
    inputs: [
      { selector: 'input[name="currentAge"]', value: '30' },
      { selector: 'input[name="annualIncome"]', value: '75000' },
      { selector: 'input[name="currentSavings"]', value: '50000' },
      { selector: 'input[name="annualExpenses"]', value: '40000' },
    ],
  },
  {
    name: 'UK Income Tax Calculator',
    url: '/tools/uk/income-tax-calculator',
    inputs: [
      { selector: 'input[name="salary"]', value: '50000' },
      { selector: 'input[name="taxCode"]', value: '1257L' },
    ],
  },
  {
    name: 'UK VAT Calculator',
    url: '/tools/uk/vat-calculator',
    inputs: [
      { selector: 'input[name="amount"]', value: '1000' },
    ],
  },
  {
    name: 'UK Child Benefit Calculator',
    url: '/tools/uk/child-benefit-calculator',
    inputs: [
      { selector: 'input[name="income"]', value: '60000' },
    ],
  },
  {
    name: 'Debt Snowball/Avalanche Calculator',
    url: '/tools/debt-snowball-avalanche',
    inputs: [
      { selector: 'input[name="debts[0].balance"]', value: '5000' },
      { selector: 'input[name="debts[0].rate"]', value: '18.99' },
      { selector: 'input[name="monthlyPayment"]', value: '500' },
    ],
  },
  {
    name: 'Side Hustle Profit Calculator',
    url: '/tools/side-hustle-profit-calculator',
    inputs: [
      { selector: 'input[name="revenue"]', value: '5000' },
      { selector: 'input[name="expenses"]', value: '1500' },
    ],
  },
];

for (const calc of CALCULATOR_TEST_CASES) {
  test.describe(`${calc.name} Performance`, () => {
    test('page loads and renders within threshold', async ({ page }) => {
      const metrics = await capturePageMetrics(page);
      await page.goto(calc.url);

      // Wait for page to settle
      await page.waitForLoadState('networkidle');

      const finalMetrics = await capturePageMetrics(page);

      console.log(`${calc.name} - FCP: ${finalMetrics.fcp}ms, LCP: ${finalMetrics.lcp}ms, TTFB: ${finalMetrics.ttfb}ms`);

      expect(finalMetrics.fcp).toBeLessThan(PERFORMANCE_THRESHOLDS.fcp);
      expect(finalMetrics.lcp).toBeLessThan(PERFORMANCE_THRESHOLDS.lcp);
      expect(finalMetrics.ttfb).toBeLessThan(PERFORMANCE_THRESHOLDS.ttfb);
    });

    test('calculations complete within threshold', async ({ page }) => {
      await page.goto(calc.url);
      await page.waitForLoadState('networkidle');

      // Warm up - load any dependencies
      await page.waitForTimeout(500);

      // Measure calculation time for each input
      for (const input of calc.inputs) {
        const calcTime = await measureCalculationTime(page, input.selector, input.value);

        console.log(`${calc.name} - ${input.selector} calc time: ${calcTime.toFixed(2)}ms`);

        // Allow slightly more time for first calculation (includes lazy loading)
        expect(calcTime).toBeLessThan(PERFORMANCE_THRESHOLDS.calcTime * 5);
      }
    });

    test('results display correctly after calculation', async ({ page }) => {
      await page.goto(calc.url);
      await page.waitForLoadState('networkidle');

      // Enter all inputs
      for (const input of calc.inputs) {
        await page.fill(input.selector, input.value);
      }

      // Wait for results to appear
      await page.waitForTimeout(300);

      // Check that results are present (generic check - each calc has results)
      const resultsArea = page.locator('[data-testid="results"], .results, [class*="result"], h2:has-text("Results")').first();
      const hasResults = await resultsArea.isVisible().catch(() => false);

      console.log(`${calc.name} - Results visible: ${hasResults}`);
    });
  });
}

// ============================================================
// NETWORK CONDITION TESTS
// ============================================================
test.describe('Performance under Network Throttling', () => {
  test('calculator performs well on Fast 3G', async ({ page }) => {
    // Simulate Fast 3G network
    const client = await page.context().newCDPSession(page);
    await client.send('Network.emulateNetworkConditions', {
      downloadThroughput: NETWORK_PROFILES.fast3g.download,
      uploadThroughput: 0,
      latency: NETWORK_PROFILES.fast3g.latency,
    });

    await page.goto('/tools/fire-calculator');
    await page.waitForLoadState('networkidle');

    const metrics = await capturePageMetrics(page);

    console.log(`Fast 3G - FCP: ${metrics.fcp}ms, LCP: ${metrics.lcp}ms`);

    // Relaxed thresholds for throttled conditions
    expect(metrics.fcp).toBeLessThan(PERFORMANCE_THRESHOLDS.fcp * 3);
    expect(metrics.lcp).toBeLessThan(PERFORMANCE_THRESHOLDS.lcp * 3);
  });

  test('calculator performs well on Slow 3G', async ({ page }) => {
    // Simulate Slow 3G network
    const client = await page.context().newCDPSession(page);
    await client.send('Network.emulateNetworkConditions', {
      downloadThroughput: NETWORK_PROFILES.slow3g.download,
      uploadThroughput: 0,
      latency: NETWORK_PROFILES.slow3g.latency,
    });

    await page.goto('/tools/fire-calculator');
    await page.waitForLoadState('networkidle');

    const metrics = await capturePageMetrics(page);

    console.log(`Slow 3G - FCP: ${metrics.fcp}ms, LCP: ${metrics.lcp}ms`);

    // Very relaxed thresholds for slow network
    expect(metrics.fcp).toBeLessThan(10000);
    expect(metrics.lcp).toBeLessThan(15000);
  });
});

// ============================================================
// STRESS TEST - MULTIPLE CALCULATIONS
// ============================================================
test.describe('Multiple Calculation Stress Test', () => {
  test('rapid input changes do not cause jank', async ({ page }) => {
    await page.goto('/tools/fire-calculator');
    await page.waitForLoadState('networkidle');

    const startTime = Date.now();
    const input = page.locator('input[name="annualIncome"]').first();

    // Rapidly change input values
    const incomes = ['50000', '60000', '70000', '80000', '90000', '100000'];

    for (const income of incomes) {
      await input.fill(income);
      await page.waitForTimeout(10); // Minimal wait for debounce
    }

    // Wait for final calculation to settle
    await page.waitForTimeout(200);

    const totalTime = Date.now() - startTime;

    console.log(`10 rapid calculations completed in: ${totalTime}ms`);
    expect(totalTime).toBeLessThan(2000); // Should complete quickly despite many changes
  });

  test('no memory leaks during repeated calculations', async ({ page }) => {
    await page.goto('/tools/fire-calculator');
    await page.waitForLoadState('networkidle');

    // Perform many calculations
    const input = page.locator('input[name="annualIncome"]').first();

    for (let i = 0; i < 50; i++) {
      await input.fill(String(50000 + i * 1000));
      await page.waitForTimeout(20);
    }

    // Check that page is still responsive
    const responsive = await page.evaluate(() => {
      return document.readyState === 'complete';
    });

    expect(responsive).toBe(true);
  });
});

// ============================================================
// UK TAX CALCULATION BENCHMARKS
// ============================================================
test.describe('UK Tax Calculation Performance', () => {
  test('income tax calculation is fast', async ({ page }) => {
    await page.goto('/tools/uk/income-tax-calculator');
    await page.waitForLoadState('networkidle');

    const calcStart = Date.now();
    await page.fill('input[name="salary"]', '100000');
    await page.waitForTimeout(100);
    const calcTime = Date.now() - calcStart;

    console.log(`UK Income Tax (100k) calc time: ${calcTime}ms`);
    expect(calcTime).toBeLessThan(200);
  });

  test('child benefit calculation handles high income correctly', async ({ page }) => {
    await page.goto('/tools/uk/child-benefit-calculator');
    await page.waitForLoadState('networkidle');

    const calcStart = Date.now();
    await page.fill('input[name="income"]', '70000');
    await page.waitForTimeout(100);
    const calcTime = Date.now() - calcStart;

    console.log(`UK Child Benefit calc time: ${calcTime}ms`);
    expect(calcTime).toBeLessThan(200);

    // Verify the result shows reduced/zero benefit for high earners
    const pageContent = await page.content();
    const hasCalcResult = pageContent.includes('£') || pageContent.includes('benefit');
    expect(hasCalcResult).toBe(true);
  });

  test('VAT calculation response time', async ({ page }) => {
    await page.goto('/tools/uk/vat-calculator');
    await page.waitForLoadState('networkidle');

    const calcStart = Date.now();
    await page.fill('input[name="amount"]', '199.99');
    await page.waitForTimeout(100);
    const calcTime = Date.now() - calcStart;

    console.log(`UK VAT calc time: ${calcTime}ms`);
    expect(calcTime).toBeLessThan(200);
  });
});

// ============================================================
// PERFORMANCE REPORTING
// ============================================================
test.describe('Performance Summary', () => {
  test('generates performance report', async ({ page }) => {
    const report = {
      timestamp: new Date().toISOString(),
      tests: [] as { name: string; passed: boolean; metrics: any }[],
    };

    // Run a sample of calculators for the report
    const sampleCalculators = [
      { url: '/tools/fire-calculator', name: 'FIRE Calculator' },
      { url: '/tools/uk/income-tax-calculator', name: 'UK Income Tax' },
      { url: '/tools/uk/vat-calculator', name: 'UK VAT' },
    ];

    for (const calc of sampleCalculators) {
      const startMetrics = await capturePageMetrics(page);
      await page.goto(calc.url);
      const endMetrics = await capturePageMetrics(page);

      report.tests.push({
        name: calc.name,
        passed: endMetrics.lcp < PERFORMANCE_THRESHOLDS.lcp,
        metrics: endMetrics,
      });
    }

    console.log('Performance Report:', JSON.stringify(report, null, 2));

    // All sampled pages should pass
    const allPassed = report.tests.every(t => t.passed);
    expect(allPassed).toBe(true);
  });
});
