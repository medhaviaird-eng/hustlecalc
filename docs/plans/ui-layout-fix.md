# UI Layout Fix Plan — GrindStack

> **Status:** Draft | **Date:** 2026-05-12

---

## Problem Statement

The website has a narrow, centered layout that wastes screen real estate on modern wide monitors (1440px+). Content is constrained to 720-1100px while the nav is only 896px wide, creating excessive whitespace on large screens.

**Symptoms:**
- Large empty space on left/right of all content on wide screens
- Calculator two-column layout feels cramped (55/45 split)
- Category cards have too much vertical padding, not enough horizontal density
- Value props section looks sparse with only 3 columns at narrow width

---

## Layout Analysis

### Current Widths
| Element | Current Max-Width | Screen Width Used (1440px) |
|---------|------------------|---------------------------|
| Nav | 4xl (896px) | 62% |
| Hero | 720px inline | 50% |
| Value Props | 960px | 67% |
| Categories | 960px | 67% |
| Calculator Page | 1100px | 76% |
| Footer | 960px | 67% |

### Root Causes
1. Tailwind config only defines `max-w-calc: 960px`
2. No container override — uses Tailwind defaults
3. Inline `style={{ maxWidth: '720px' }}` on hero hard-codes narrow width
4. Calculator shell uses fixed 55/45 grid split

---

## Fix Plan

### Task 1: Update Tailwind Container Width

**File:** `tailwind.config.ts`

- [ ] Add wider max-widths to theme:
```ts
maxWidth: {
  calc: '960px',
  container: '1280px',    // Main content container
  nav: '1280px',         // Match container
  calculator: '1400px',   // Wider for calculator pages
  wide: '1536px',        // Extra wide for hero/stats
},
```

---

### Task 2: Fix Homepage Hero Section

**File:** `src/app/page.tsx`

- [ ] Change hero from inline `style={{ maxWidth: '720px' }}` to use Tailwind class
- [ ] Center-align but use `max-w-3xl` (48rem = 768px) minimum, or remove constraint for full bleed

---

### Task 3: Widen Calculator Shell Layout

**File:** `src/components/CalculatorShell.tsx`

- [ ] Change grid from `md:grid-cols-[55%_45%]` to `lg:grid-cols-[60%_40%]`
- [ ] Increase container max-width on calculator pages to `max-w-[1400px]`

---

### Task 4: Widen Category Cards Section

**File:** `src/app/page.tsx`

- [ ] Change categories section from `maxWidth: '960px'` to `max-w-5xl` (1024px) or `max-w-container`
- [ ] Add 3-column grid on xl screens: `xl:grid-cols-3`

---

### Task 5: Update Nav Width

**File:** `src/app/layout.tsx`

- [ ] Change nav from `max-w-4xl` to `max-w-container`

---

### Task 6: Update Footer Width

**File:** `src/app/page.tsx`

- [ ] Change footer from inline `maxWidth: '960px'` to `max-w-container`

---

### Task 7: Verify Responsive Breakpoints

**All affected files**

- [ ] Test at: 375px (mobile), 768px (tablet), 1024px (laptop), 1440px (desktop), 1920px (ultrawide)
- [ ] Ensure no horizontal overflow on any breakpoint
- [ ] Verify calculators still look good on tablet (768px)

---

## Testing

After each task, verify:
1. No horizontal scrollbar appears
2. Content doesn't touch screen edges
3. Layout remains balanced (not pushed to one side)
4. Mobile/tablet still work correctly

```bash
# Start dev server
npm run dev

# Test at different viewport widths using Playwright
npx playwright test tests/e2e/mobile-responsive.spec.ts
```

---

## Files to Modify

1. `tailwind.config.ts` — Add wider max-width tokens
2. `src/app/layout.tsx` — Nav width
3. `src/app/page.tsx` — Hero, categories, footer widths
4. `src/components/CalculatorShell.tsx` — Grid split ratio

---

## Success Criteria

- [ ] On 1440px screen: content uses 90%+ of width (no huge empty margins)
- [ ] On 1920px: content uses 80%+ of width with reasonable margins
- [ ] On mobile (375px): single column, no horizontal scroll
- [ ] Calculator two-column layout feels balanced (not cramped)
- [ ] Category cards display in 2-3 columns depending on screen width
