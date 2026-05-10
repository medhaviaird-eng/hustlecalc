# Technical Debt Audit — GrindStack (MED-122)

**Audited:** 2026-05-10
**Auditor:** CTO Agent
**Scope:** Full codebase — 234 TSX files, 117 components, 16 API routes

---

## Summary

The codebase is in good shape overall — clean build, strict TypeScript, consistent design system. However, there are clear debt patterns worth addressing. Prioritization below reflects both **impact** (how much the debt costs us now) and **effort** (how hard it is to fix).

---

## Priority 1 — High Impact, Low Effort

### 1. Stripe Webhook TODOs (🔴 Critical)
**Files:** `src/app/api/stripe/webhook/route.ts:45,67,92`
**Impact:** These are placeholder code paths for real business logic (create/update user, revoke Pro access, notify on failed payment). Until resolved, Stripe events leak silently — users who cancel won't have access revoked, failed payments won't trigger retry emails.
**Effort:** Low — logic is stubbed, needs implementation.
**Fix:** Implement user record management or wire to an external auth provider (e.g., NextAuth).

---

### 2. No Auth System (🔴 Critical)
**Impact:** No user accounts means no saved calculations across devices, no per-user history, no metered paywall. MED-122 blocked the paywall from being enforceable — currently any Pro feature is open to all.
**Effort:** Medium-high — requires architecture decision (NextAuth? Clerk? Supabase Auth?).
**Note:** This is a known gap. MED-26 review flagged it. Budget and timeline determine approach.

---

## Priority 2 — Medium Impact

### 3. Giant Calculator Components (🟡 Major)
**Files:** See table below.

| File | Lines | Issue |
|------|-------|-------|
| `src/components/calculators/UkPensionWithdrawalCalculator.tsx` | 819 | Very large |
| `src/components/calculators/UkOvertimeCalculator.tsx` | 797 | Very large |
| `src/components/calculators/UkVatCalculator.tsx` | 734 | Large |
| `src/components/calculators/UkBudgetCalculator.tsx` | 726 | Large |
| `src/components/calculators/UkMaternityPayCalculator.tsx` | 706 | Large |

**Impact:** Hard to test, hard to modify safely, hard to onboard into. These are single-responsibility violations — each file likely holds multiple calculator modes or report sections.
**Effort:** Medium — requires careful extraction and test coverage.
**Threshold:** Files over ~500 lines should be reviewed for extraction opportunities.

---

### 4. API Route Number Parsing (🟡 Moderate)
**Files:** `src/app/api/uk-tax/*.ts` (10+ routes)
**Impact:** 8+ API routes use inline `Number()`, `Math.floor(Number(...))`, and `clamp()` instead of centralized validation. Risk of inconsistent sanitization across routes.
**Effort:** Low — `validation.ts` already has `parseNumber()`, `validateCurrency()`, `clampNumber()`. Routes should be updated to import from there instead of inlining `Number()`.
**Fix:** Refactor API routes to use `src/lib/validation.ts` helpers consistently.

---

### 5. TypeScript Suppressions (🟡 Moderate)
**Files:** 3 files with targeted suppressions:

| File | Line | Suppression |
|------|------|-------------|
| `BaristaFireCalculator.tsx` | 125 | `react-hooks/exhaustive-deps` |
| `FireCalculator.tsx` | 90 | `typescript-eslint/no-explicit-any` |
| `FatFireCalculator.tsx` | 94 | `typescript-eslint/no-unused-vars` |

**Impact:** Low risk individually — these are targeted, not pervasive. But `any` in FireCalculator is worth auditing.
**Effort:** Low — each suppression has a clear fix (type the variable, move the dependency).
**Fix:** Audit and resolve each suppression individually.

---

### 6. Analytics Stub (`src/lib/analytics.ts`) (🟡 Moderate)
**Impact:** Plausible is installed (script in layout), but `trackEvent`, `trackCalculator`, `trackProConversion`, etc. are wired but may not be called everywhere. No tracking coverage data to confirm all events fire on all pages.
**Effort:** Low — add Playwright test to verify events fire on key pages.
**Note:** MED-26 review flagged this. Tracking coverage verification should be part of QA.

---

### 7. Google Fonts via `<link>` (🟡 Moderate)
**File:** `src/app/layout.tsx:52-56`
**Impact:** Fonts loaded via traditional `<link>` in `<head>` instead of Next.js `next/font/google`. This adds latency (fonts block render) and causes CLS (layout shift as fonts load). Also blocks static generation / ISR.
**Effort:** Low — Next.js provides `next/font/google` which auto-optimizes font loading.
**Fix:** Migrate to `next/font/google` with `display: swap`.

---

## Priority 3 — Lower Impact / Nice-to-Have

### 8. `calcHistory` In-Memory Store (🟢 Minor)
**File:** `src/lib/calcHistory.ts`
**Impact:** Calculation history uses an in-memory `Map` — data lost on server restart, no persistence, no horizontal scaling. If this becomes user-facing, it needs a database backend.
**Effort:** Medium — requires database selection and migration.
**Note:** Only matters once auth lands. Keep in mind for auth implementation.

---

### 9. `pages/` Directory (🟢 Minor)
**Status:** Empty — confirmed via `ls pages/` check. No Pages Router legacy code.
**Impact:** None — just noting it's clean.
**Effort:** N/A.

---

### 10. `tailwind.config.ts` Content Paths (🟢 Minor)
**File:** `tailwind.config.ts:5`
**Pattern:** `'./src/pages/**/*.{js,ts,jsx,tsx,mdx}'` — references `pages/` which doesn't exist.
**Impact:** Tailwind scans a non-existent directory on every build. Negligible perf impact, but creates misleading config.
**Effort:** Trivial — remove the `pages/**` glob.
**Fix:** `rm ./src/pages` (empty dir) and remove from content globs.

---

### 11. No End-to-End Tests (🟢 Minor)
**Impact:** Playwright is installed but tests appear minimal (QA reports reference smoke tests only). No test coverage for core calculator flows.
**Effort:** Medium — requires dedicated QA/test-writing effort.
**Note:** This is a capacity issue, not a code quality issue per se. MED-85 references QA agent setup.

---

## Debt Register

| # | Item | Files Affected | Priority | Est. Effort | Status |
|---|------|----------------|----------|-------------|--------|
| 1 | Stripe webhook TODOs | 1 | 🔴 P1 | Low | Unfixed |
| 2 | No auth system | All | 🔴 P1 | High | Unfixed |
| 3 | Giant calculator components | 5 | 🟡 P2 | Medium | Unfixed |
| 4 | Inline number parsing | 10+ API routes | 🟡 P2 | Low | Unfixed |
| 5 | TypeScript suppressions | 3 files | 🟡 P2 | Low | Unfixed |
| 6 | Analytics not verified | `lib/analytics.ts` | 🟡 P2 | Low | Unfixed |
| 7 | Google Fonts via `<link>` | `layout.tsx` | 🟡 P2 | Low | Unfixed |
| 8 | calcHistory in-memory | `lib/calcHistory.ts` | 🟢 P3 | Medium | Unfixed |
| 9 | `pages/` dir (empty) | N/A | 🟢 P3 | Trivial | Clean |
| 10 | Tailwind content glob | `tailwind.config.ts` | 🟢 P3 | Trivial | Unfixed |
| 11 | No E2E tests | Test suite | 🟢 P3 | Medium | Unfixed |

---

## Recommended Immediate Actions

1. **Resolve Stripe webhook TODOs** — 1 file, 3 stubs, business-critical.
2. **Migrate Google Fonts** — low effort, measurably improves Core Web Vitals.
3. **Standardize API number parsing** — use `validation.ts` across all UK-tax routes.
4. **Remove stale Tailwind content glob** — trivial cleanup.
5. **Audit auth approach** — block on paywall enforcement.

---

## Appendix: Audit Commands Used

```bash
# Count files
find src -name "*.tsx" | wc -l  # 234

# Suppressions
grep -rn "eslint-disable\|@ts-ignore\|@ts-expect-error" src --include="*.tsx" --include="*.ts"

# TODOs
grep -rn "TODO\|FIXME\|HACK\|DEPRECATED" src --include="*.tsx" --include="*.ts"

# Large files
wc -l src/components/calculators/*.tsx | sort -rn | head -20

# External CDNs
grep -rn "https://fonts.googleapis.com\|cdn\|unpkg" src --include="*.tsx" --include="*.ts"

# TypeScript any
grep -rn "any)" src --include="*.tsx" --include="*.ts" | wc -l
```
