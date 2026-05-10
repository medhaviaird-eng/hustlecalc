# HustleCalc E2E Test Framework

Playwright-based end-to-end testing framework for HustleCalc.

## Setup

```bash
# Install dependencies
npm install

# Install Playwright browsers
npm run test:e2e:install

# Run tests
npm run test:e2e
```

## Test Scripts

| Command | Description |
|---------|-------------|
| `npm run test:e2e` | Run all E2E tests |
| `npm run test:e2e:ui` | Run tests with Playwright UI |
| `npm run test:e2e:headed` | Run tests in headed mode |
| `npm run test:e2e:smoke` | Run smoke tests only (`@smoke` tagged) |
| `npm run test:e2e:debug` | Run tests in debug mode |
| `npm run test:e2e:report` | Open Playwright HTML report |
| `npm run test:e2e:install` | Install Playwright browsers |

## Running Tests

### Local Development
```bash
# Run all tests (dev server auto-started)
npm run test:e2e

# Run smoke tests only (faster)
npm run test:e2e:smoke

# Open UI mode for interactive testing
npm run test:e2e:ui
```

### CI/CD
```bash
# CI runs with:
# - 50% parallel workers
# - 2 retries on failure
# - HTML report generated
CI=true npm run test:e2e
```

## Test Organization

```
tests/e2e/
├── pages/              # Page Object Models
│   ├── base.page.ts
│   ├── homepage.page.ts
│   └── tools.page.ts
├── fixtures/           # Custom test fixtures
│   └── test-fixtures.ts
├── smoke/              # Smoke test suite
│   └── smoke.spec.ts
├── *.spec.ts           # Calculator and feature tests
```

## Writing Tests

### Using Page Objects
```typescript
import { test, expect } from '@playwright/test';
import { HomepagePage } from './pages/homepage.page';

test('homepage loads', async ({ page }) => {
  const homepage = new HomepagePage(page);
  await homepage.goto();
  await homepage.expectLoaded();
});
```

### Using Fixtures
```typescript
import { test, expect } from './fixtures/test-fixtures';

test('tools page loads', async ({ tools }) => {
  await tools.goto();
  await expect(tools.heading).toBeVisible();
});
```

### Tagging Tests
```typescript
// Smoke tests - run on every PR
test('critical path @smoke', async ({ page }) => { ... });

// Slow tests - run nightly only
test('full calculation flow @slow', async ({ page }) => { ... });
```

## Configuration

See `playwright.config.ts` for:
- Browser projects (chromium, firefox, webkit, mobile)
- Timeout settings
- Retry strategy
- Report options

## Key Paths

- Homepage: `/`
- Tools: `/tools`
- UK calculators: `/tools/uk/*`
- FIRE calculator: `/tools/fire-calculator`
