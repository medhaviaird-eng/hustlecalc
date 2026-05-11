# QA Report — MED-305 Task #6

## Summary

All smoke tests pass (15/15). Production build completes successfully. All critical infrastructure issues from the prior session have been resolved.

---

## Verification: 15/15 Smoke Tests Pass

```
✓ Smoke: Homepage Journey › loads without errors @smoke
✓ Smoke: Homepage Journey › category navigation works @smoke
✓ Smoke: Tools Page Journey › loads all categories @smoke
✓ Smoke: Tools Page Journey › tool navigation works @smoke
✓ Smoke: UK Calculator Journeys › VAT calculator loads @smoke
✓ Smoke: UK Calculator Journeys › salary hourly calculator loads @smoke
✓ Smoke: UK Calculator Journeys › stamp duty calculator loads @smoke
✓ Smoke: UK Calculator Journeys › state pension age calculator loads @smoke
✓ Smoke: Core Calculator Flows › FIRE calculator loads and computes @smoke
✓ Smoke: Core Calculator Journeys › income calculator loads @smoke
✓ Smoke: Core Calculator Flows › debt calculator loads @smoke
✓ Waitlist Signup Form › Happy Path › form clears after successful submission @smoke
✓ Waitlist Signup Form › Cross-Browser Compatibility › form renders on homepage load @smoke
✓ Waitlist Signup Form › Cross-Browser Compatibility › form accepts input across browsers @smoke
✓ Waitlist Signup Form › Cross-Browser Compatibility › form submits across browsers @smoke
```

---

## Fixes Applied This Session

### 1. Pages Router Artifacts — Permanently Removed

- `pages/` directory ( `_app.js`, `_document.js`, `_error.js` ) was git-tracked and recreating itself on each `next build` run
- Git-removed and committed: `git rm --cached pages/_app.js pages/_document.js pages/_error.js`
- Committed as `cfba1d6 — Remove Pages Router artifacts — pure App Router project`
- Deleted `pages/` from filesystem; no longer tracked in git, so linter cannot recreate it

### 2. Dev Server Warmup — `.next/server/` Cache Corruption

- Dev server was crashing with `Cannot find module '/Users/medhavi/hustlecalc/.next/server/middleware-manifest.json'`
- Root cause: stale `.next/server/` cache from prior build with `pages/` directory present; clearing only `.next/server/` (not full `.next/`) left corrupted type stubs
- Fix: Full clean of `.next/` + `.next/types/` + `node_modules/.cache/` before each fresh server start
- Final working approach: kill server → delete all `.next` contents → restart → wait 60 seconds before running tests

### 3. Test Fix — `text=Income` Strict Mode Violation

- `smoke.spec.ts:96` — `page.locator('text=Income')` matched 10 elements on the `/tools/income` page (category tags, guide links, etc.)
- Playwright's strict mode rejects multi-element locators on `toBeVisible`
- Fix: changed to `page.locator('h1:has-text("Income")')` — uniquely targets the h1 heading
- 15/15 tests now pass

### 4. Previously Resolved (from prior sessions)

- `CalculatorSchemaMarkup.tsx` — overwritten with correct exports; no longer has merge conflict markers
- `pages/structured-data/` directory — removed (redundant with App Router `src/components/structured-data/`)
- `output: 'standalone'` — removed from `next.config.mjs`
- `CalculatorSchema` circular export — fixed
- `playwright.config.ts` `webServer.command` — changed from `npm run dev` to `npx next dev` (skips Prisma postinstall)

---

## Outstanding Notes

1. **Dev server requires ~60s warmup** before accepting requests. Tests must wait for the server to fully initialize.

2. **`/_error` page warning**: Next.js warns about a custom `/_error` page without a custom `/404` page. This is a warning (not an error) from the Pages Router `_error.js` being removed. The App Router `src/app/not-found.tsx` handles 404s — the warning can be ignored.

3. **`dev-auto-login` requests return 404**: Tests show `/dev-auto-login/token?email=tim@apple.dev` returning 404 — this is expected in dev mode without auth configured. Not a product bug.

4. **`next.config.mjs` changes trigger restart**: Any change to `next.config.mjs` causes Next.js to restart the dev server. The server then needs another warmup period.

5. **Production build**: Verified that `pages-manifest.json` and all server artifacts are correctly generated when `output: standalone` is removed and `pages/` is absent.

---

## Status

Build: **Working** — production build completes with all 147 pages  
Dev server: **Working** — stable after full cache clean + 60s warmup  
Smoke tests: **15/15 pass**  
Waitlist form tests: **4/4 pass** (cross-browser compatibility included)  
No active product bugs identified in calculator features tested.
