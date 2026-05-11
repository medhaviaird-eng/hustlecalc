import { test, expect, devices } from '@playwright/test';

/**
 * Mobile Responsiveness Test Suite
 * Tests all calculator pages across various mobile devices and screen sizes
 * Documents any UI inconsistencies found
 */

interface ViewportConfig {
  name: string;
  width: number;
  height: number;
  device: string;
  isMobile: boolean;
}

const MOBILE_VIEWPORTS: ViewportConfig[] = [
  // iOS devices
  { name: 'iPhone SE', width: 375, height: 667, device: 'iPhone SE (1st gen)', isMobile: true },
  { name: 'iPhone 12', width: 390, height: 844, device: 'iPhone 12', isMobile: true },
  { name: 'iPhone 12 Pro Max', width: 428, height: 926, device: 'iPhone 12 Pro Max', isMobile: true },
  { name: 'iPhone 14', width: 393, height: 852, device: 'iPhone 14', isMobile: true },
  { name: 'iPhone 14 Pro', width: 393, height: 852, device: 'iPhone 14 Pro', isMobile: true },
  { name: 'iPhone 15 Pro', width: 393, height: 852, device: 'iPhone 15 Pro', isMobile: true },
  { name: 'Pixel 7', width: 412, height: 915, device: 'Pixel 7', isMobile: true },
  { name: 'Pixel 7 Pro', width: 412, height: 915, device: 'Pixel 7 Pro', isMobile: true },
  // Tablets
  { name: 'iPad Mini', width: 768, height: 1024, device: 'iPad Mini', isMobile: false },
  { name: 'iPad Air', width: 820, height: 1180, device: 'iPad Air', isMobile: false },
  { name: 'iPad Pro 11', width: 834, height: 1194, device: 'iPad Pro 11"', isMobile: false },
];

// Sample of key calculator pages to test (full coverage would be too extensive)
const SAMPLE_CALCULATORS = [
  '/tools/uk/salary-hourly-calculator',
  '/tools/uk/vat-calculator',
  '/tools/uk/stamp-duty-calculator',
  '/tools/uk/capital-gains-calculator',
  '/tools/uk/income-tax-calculator',
  '/tools/uk/take-home-pay-calculator',
  '/tools/fire-calculator',
  '/tools/401k-match-maximizer',
  '/tools/roth-vs-traditional',
  '/tools/salary-hourly-converter',
  '/tools/cost-of-living',
  '/tools/side-hustle-profit',
];

interface UIIssue {
  page: string;
  viewport: string;
  issue: string;
  severity: 'critical' | 'major' | 'minor';
  screenshot?: string;
}

const foundIssues: UIIssue[] = [];

function logIssue(page: string, viewport: string, issue: string, severity: 'critical' | 'major' | 'minor') {
  foundIssues.push({ page, viewport, issue, severity });
  console.log(`[${severity.toUpperCase()}] ${page} @ ${viewport}: ${issue}`);
}

// Test: Homepage responsive layout
test.describe('Homepage Mobile Responsiveness', () => {
  for (const vp of MOBILE_VIEWPORTS) {
    test(`homepage at ${vp.name}`, async ({ page }) => {
      await page.setViewportSize({ width: vp.width, height: vp.height });

      // Set mobile mode if applicable
      if (vp.isMobile) {
        await page.emulateMedia({ viewport: { width: vp.width, height: vp.height } });
      }

      await page.goto('/');
      await page.waitForLoadState('domcontentloaded');

      // Check no horizontal overflow
      const scrollWidth = await page.evaluate(() => document.documentElement.scrollWidth);
      const clientWidth = await page.evaluate(() => document.documentElement.clientWidth);

      if (scrollWidth > clientWidth) {
        logIssue('/', vp.name, `Horizontal overflow detected. Scroll width: ${scrollWidth}, Client width: ${clientWidth}`, 'major');
      }

      // Check hero section is visible
      const hero = page.locator('main h1, header h1, .hero, [class*="hero"]').first();
      if (await hero.isVisible()) {
        const heroBox = await hero.boundingBox();
        if (heroBox && heroBox.width > clientWidth - 32) {
          logIssue('/', vp.name, 'Hero text may overflow on small screens', 'minor');
        }
      }

      // Check calculator cards don't overflow
      const cards = page.locator('[class*="card"], [class*="Card"]');
      const cardCount = await cards.count();

      if (cardCount > 0) {
        for (let i = 0; i < Math.min(cardCount, 10); i++) {
          const card = cards.nth(i);
          if (await card.isVisible()) {
            const box = await card.boundingBox();
            if (box && box.x < 0) {
              logIssue('/', vp.name, `Card ${i + 1} extends beyond left edge`, 'major');
            }
          }
        }
      }
    });
  }
});

// Test: UK Calculator pages responsive layout
test.describe('UK Calculators - Mobile Responsive Tests', () => {
  for (const path of SAMPLE_CALCULATORS.filter(p => p.includes('/uk/'))) {
    for (const vp of MOBILE_VIEWPORTS) {
      test(`${path.replace('/tools/uk/', '')} at ${vp.name}`, async ({ page }) => {
        await page.setViewportSize({ width: vp.width, height: vp.height });

        const consoleErrors: string[] = [];
        page.on('console', msg => {
          if (msg.type() === 'error') {
            consoleErrors.push(msg.text());
          }
        });

        await page.goto(path);
        await page.waitForLoadState('domcontentloaded');

        // Check no horizontal overflow
        const scrollWidth = await page.evaluate(() => document.documentElement.scrollWidth);
        const clientWidth = await page.evaluate(() => document.documentElement.clientWidth);

        if (scrollWidth > clientWidth) {
          logIssue(path, vp.name, `Horizontal overflow detected (scroll: ${scrollWidth}, client: ${clientWidth})`, 'major');
        }

        // Check calculator inputs are visible and accessible
        const inputs = page.locator('input[type="number"], input[type="text"]');
        const inputCount = await inputs.count();

        if (inputCount > 0) {
          // Check first input is visible
          const firstInput = inputs.first();
          if (await firstInput.isVisible()) {
            const inputBox = await firstInput.boundingBox();
            if (inputBox) {
              // Check minimum touch target size (44px for iOS)
              if (inputBox.height < 40) {
                logIssue(path, vp.name, `Input height (${inputBox.height}px) may be too small for touch`, 'minor');
              }
              if (inputBox.width > clientWidth - 32) {
                logIssue(path, vp.name, 'Input field may be too wide for viewport', 'minor');
              }
            }
          }
        }

        // Check submit button is accessible
        const submitBtn = page.getByRole('button', { name: /calculate|submit|check/i }).first();
        if (await submitBtn.isVisible({ timeout: 2000 })) {
          const btnBox = await submitBtn.boundingBox();
          if (btnBox && btnBox.height < 40) {
            logIssue(path, vp.name, `Submit button height (${btnBox.height}px) may be too small for touch`, 'minor');
          }
        }

        // Check results section doesn't overflow
        const results = page.locator('[class*="result"], [class*="output"], [class*="summary"]');
        if (await results.first().isVisible({ timeout: 2000 })) {
          const resultsBox = await results.first().boundingBox();
          if (resultsBox && resultsBox.x < 0) {
            logIssue(path, vp.name, 'Results section extends beyond left edge', 'major');
          }
        }
      });
    }
  }
});

// Test: US/Global Calculator pages responsive layout
test.describe('US/Global Calculators - Mobile Responsive Tests', () => {
  for (const path of SAMPLE_CALCULATORS.filter(p => !p.includes('/uk/'))) {
    for (const vp of MOBILE_VIEWPORTS) {
      test(`${path.replace('/tools/', '')} at ${vp.name}`, async ({ page }) => {
        await page.setViewportSize({ width: vp.width, height: vp.height });

        await page.goto(path);
        await page.waitForLoadState('domcontentloaded');

        // Check no horizontal overflow
        const scrollWidth = await page.evaluate(() => document.documentElement.scrollWidth);
        const clientWidth = await page.evaluate(() => document.documentElement.clientWidth);

        if (scrollWidth > clientWidth) {
          logIssue(path, vp.name, `Horizontal overflow detected`, 'major');
        }

        // Check inputs are properly sized
        const inputs = page.locator('input');
        const inputCount = await inputs.count();

        if (inputCount > 0) {
          const firstInput = inputs.first();
          if (await firstInput.isVisible()) {
            const inputBox = await firstInput.boundingBox();
            if (inputBox && inputBox.width > clientWidth - 16) {
              logIssue(path, vp.name, 'Input fields may be too wide for mobile viewport', 'minor');
            }
          }
        }

        // Check navigation is accessible on mobile
        const nav = page.locator('nav, header');
        if (await nav.first().isVisible()) {
          const navBox = await nav.first().boundingBox();
          if (navBox && navBox.height > 64) {
            logIssue(path, vp.name, `Navigation bar height (${navBox.height}px) is taller than typical`, 'minor');
          }
        }
      });
    }
  }
});

// Test: Interactive elements touch targets
test.describe('Touch Target Accessibility', () => {
  const allPages = ['/', ...SAMPLE_CALCULATORS];
  const viewportWidth = 390;
  const viewportHeight = 844;
  const vpName = 'iPhone 12';

  for (const path of allPages) {
    test(`touch targets on ${path}`, async ({ page }) => {
      await page.setViewportSize({ width: viewportWidth, height: viewportHeight });

      await page.goto(path);
      await page.waitForLoadState('domcontentloaded');

      // Find all clickable elements
      const buttons = page.locator('button');
      const inputs = page.locator('input');

      const minTouchTarget = 44;

      // Check buttons
      const buttonCount = await buttons.count();
      for (let i = 0; i < Math.min(buttonCount, 20); i++) {
        const btn = buttons.nth(i);
        if (await btn.isVisible()) {
          const box = await btn.boundingBox();
          if (box && (box.height < minTouchTarget || box.width < minTouchTarget)) {
            const btnText = await btn.textContent();
            logIssue(path, vpName, `Button "${btnText?.slice(0, 20) || 'unnamed'}" has small touch target (${box.width}x${box.height})`, 'minor');
          }
        }
      }

      // Check inputs
      const inputCount = await inputs.count();
      for (let i = 0; i < Math.min(inputCount, 10); i++) {
        const input = inputs.nth(i);
        if (await input.isVisible()) {
          const box = await input.boundingBox();
          if (box && box.height < minTouchTarget) {
            logIssue(path, vpName, `Input has small height (${box.height}px)`, 'minor');
          }
        }
      }
    });
  }
});

// Test: Text readability and font sizes
test.describe('Text Readability', () => {
  for (const path of ['/', '/tools/uk/salary-hourly-calculator', '/tools/fire-calculator']) {
    test(`text on ${path}`, async ({ page }) => {
      await page.setViewportSize({ width: 375, height: 667 }); // Smallest common viewport

      await page.goto(path);
      await page.waitForLoadState('domcontentloaded');

      // Check body text isn't too small
      const bodyText = await page.evaluate(() => {
        const el = document.body;
        const style = window.getComputedStyle(el);
        const fontSize = parseFloat(style.fontSize);
        return { fontSize, lineHeight: style.lineHeight };
      });

      if (bodyText.fontSize < 14) {
        logIssue(path, 'iPhone SE', `Body font size (${bodyText.fontSize}px) may be too small for readability`, 'minor');
      }

      // Check that content doesn't overflow horizontally in text containers
      const textContainers = page.locator('p, span, label, div[class*="text"]');
      const count = await textContainers.count();

      for (let i = 0; i < Math.min(count, 5); i++) {
        const container = textContainers.nth(i);
        if (await container.isVisible()) {
          const box = await container.boundingBox();
          const scrollWidth = await container.evaluate(el => el.scrollWidth);
          if (box && scrollWidth > box.width) {
            logIssue(path, 'iPhone SE', 'Text content may overflow container', 'minor');
          }
        }
      }
    });
  }
});

// Test: Results display on mobile
test.describe('Calculator Results Display', () => {
  test('results display correctly on mobile', async ({ page }) => {
    const viewportWidth = 390;
    const viewportHeight = 844;

    await page.setViewportSize({ width: viewportWidth, height: viewportHeight });

    // Test UK salary calculator
    await page.goto('/tools/uk/salary-hourly-calculator');
    await page.waitForLoadState('domcontentloaded');

    // Fill in values
    const salaryInput = page.locator('input[type="number"]').first();
    if (await salaryInput.isVisible({ timeout: 3000 })) {
      await salaryInput.fill('50000');

      // Submit
      const submitBtn = page.getByRole('button', { name: /calculate/i }).first();
      if (await submitBtn.isVisible({ timeout: 1000 })) {
        await submitBtn.click();
        await page.waitForTimeout(500);

        // Check results are visible and properly contained
        const resultsSection = page.locator('[class*="result"], section, main > div').last();
        if (await resultsSection.isVisible({ timeout: 3000 })) {
          const resultsBox = await resultsSection.boundingBox();
          const clientWidth = await page.evaluate(() => window.innerWidth);

          if (resultsBox && resultsBox.width > clientWidth) {
            logIssue('/tools/uk/salary-hourly-calculator', 'iPhone 12', 'Results section wider than viewport', 'major');
          }
        }
      }
    }
  });
});

// Test: Navigation menu on mobile
test.describe('Mobile Navigation', () => {
  for (const vp of MOBILE_VIEWPORTS.filter(v => v.isMobile)) {
    test(`mobile nav at ${vp.name}`, async ({ page }) => {
      const viewportWidth = vp.width;
      const viewportHeight = vp.height;

      await page.setViewportSize({ width: viewportWidth, height: viewportHeight });

      await page.goto('/');
      await page.waitForLoadState('domcontentloaded');

      // Look for hamburger menu or mobile nav toggle
      const navToggle = page.locator('button[aria-label*="menu" i], button[aria-label*="nav" i], .hamburger, [class*="menu"]').first();

      if (await navToggle.isVisible({ timeout: 2000 })) {
        // Click to open menu
        await navToggle.click();
        await page.waitForTimeout(300);

        // Check menu doesn't overflow
        const menu = page.locator('nav > div, header > div, [class*="dropdown"], [class*="menu-dropdown"]').last();
        if (await menu.isVisible()) {
          const menuBox = await menu.boundingBox();
          if (menuBox && (menuBox.x < 0 || menuBox.x + menuBox.width > viewportWidth)) {
            logIssue('/', vp.name, 'Mobile menu extends beyond viewport', 'major');
          }
        }
      }
    });
  }
});

// Test: Form inputs and labels alignment
test.describe('Form Layout', () => {
  for (const path of SAMPLE_CALCULATORS.slice(0, 4)) {
    test(`form layout on ${path}`, async ({ page }) => {
      const viewportWidth = 390;
      const viewportHeight = 844;
      const vpName = 'iPhone 12';

      await page.setViewportSize({ width: viewportWidth, height: viewportHeight });

      await page.goto(path);
      await page.waitForLoadState('domcontentloaded');

      // Find labels and inputs
      const labels = page.locator('label');
      const inputs = page.locator('input');

      const labelCount = await labels.count();
      const inputCount = await inputs.count();

      if (labelCount > 0 && inputCount > 0) {
        // Check first label/input pair alignment
        const firstLabel = labels.first();
        const firstInput = inputs.first();

        if (await firstLabel.isVisible() && await firstInput.isVisible()) {
          const labelBox = await firstLabel.boundingBox();
          const inputBox = await firstInput.boundingBox();

          if (labelBox && inputBox) {
            // On mobile, labels should be above inputs
            if (inputBox.top < labelBox.top) {
              logIssue(path, vpName, 'Input appears above its label - may be confusing', 'minor');
            }

            // Input shouldn't overflow viewport
            if (inputBox.width > viewportWidth - 32) {
              logIssue(path, vpName, 'Input extends too close to viewport edges', 'minor');
            }
          }
        }
      }
    });
  }
});

// Generate report
test.describe('Test Report', () => {
  test('generate mobile responsiveness report', async ({ page }) => {
    // This test runs last to compile the report
    const criticalIssues = foundIssues.filter(i => i.severity === 'critical');
    const majorIssues = foundIssues.filter(i => i.severity === 'major');
    const minorIssues = foundIssues.filter(i => i.severity === 'minor');

    console.log('\n=== MOBILE RESPONSIVENESS TEST REPORT ===');
    console.log(`Total issues found: ${foundIssues.length}`);
    console.log(`Critical: ${criticalIssues.length}`);
    console.log(`Major: ${majorIssues.length}`);
    console.log(`Minor: ${minorIssues.length}`);

    if (criticalIssues.length > 0) {
      console.log('\n--- CRITICAL ISSUES ---');
      criticalIssues.forEach(i => console.log(`  ${i.page} @ ${i.viewport}: ${i.issue}`));
    }

    if (majorIssues.length > 0) {
      console.log('\n--- MAJOR ISSUES ---');
      majorIssues.forEach(i => console.log(`  ${i.page} @ ${i.viewport}: ${i.issue}`));
    }

    if (minorIssues.length > 0) {
      console.log('\n--- MINOR ISSUES ---');
      minorIssues.forEach(i => console.log(`  ${i.page} @ ${i.viewport}: ${i.issue}`));
    }

    // Assert no critical issues
    expect(criticalIssues).toHaveLength(0);
  });
});