# HustleCalc / GrindStack — UI/UX Design Brief

> **Version:** 1.0 | **Status:** Active | **Last Updated:** 2026-05-12

---

## 1. Design Language

### 1.1 Brand Personality

- **Professional but approachable** — credible as a financial tool, not intimidating
- **Clean and focused** — no clutter, no ads, no distractions
- **Instant and confident** — results feel immediate and trustworthy
- **Informative** — shows the "why" behind numbers, not just the result

### 1.2 Visual Identity

| Element | Value |
|---|---|
| **Logo** | "HustleCalc" wordmark + calculator icon |
| **Tagline** | "UK's smartest calculator" |
| **Primary Color** | `#2563eb` (blue-600) — trust, clarity |
| **Secondary Color** | `#10b981` (emerald-500) — positive outcomes, money |
| **Accent Color** | `#f59e0b` (amber-500) — warnings, attention |
| **Background** | `#fafafa` (neutral-50) |
| **Card Background** | `#ffffff` (white) |
| **Text Primary** | `#1f2937` (gray-800) |
| **Text Secondary** | `#6b7280` (gray-500) |
| **Border** | `#e5e7eb` (gray-200) |
| **Error** | `#ef4444` (red-500) |

### 1.3 Typography

| Element | Font | Weight | Size |
|---|---|---|---|
| **Headings** | Inter | 600–700 | 20–32px |
| **Body** | Inter | 400 | 14–16px |
| **Calculator Labels** | Inter | 500 | 14px |
| **Result Values** | Inter | 700 | 24–36px |
| **Monospace (numbers)** | JetBrains Mono | 500 | 14–24px |

### 1.4 Spacing System

Base unit: 4px (Tailwind default)
- Padding cards: `p-6` (24px)
- Gap between sections: `gap-6` (24px)
- Input group spacing: `gap-3` (12px)
- Compact mode: `p-4 gap-4`

### 1.5 Motion

| Interaction | Animation |
|---|---|
| Result appear | Fade in + subtle scale (150ms ease-out) |
| Error shake | Horizontal shake (300ms) |
| Syncing badge | Pulse opacity (1.5s infinite) |
| Copy confirmation | Check icon fade in (200ms) |
| Chart render | Draw in from left (400ms) |

---

## 2. Layout System

### 2.1 Page Layout

```
┌─────────────────────────────────────┐
│ Header (sticky)                      │
│ Logo | Categories | Embed Button    │
├─────────────────────────────────────┤
│                                     │
│ Calculator Shell (max-w-4xl mx-auto)│
│                                     │
│ Breadcrumb                          │
│ Calculator Title + Description      │
│                                     │
│ Input Section                       │
│ ┌─────────────────────────────────┐ │
│ │ Input Groups (2-col grid)       │ │
│ └─────────────────────────────────┘ │
│                                     │
│ Calculate Button (full-width)       │
│                                     │
│ Results Section                     │
│ ┌─────────────────────────────────┐ │
│ │ Result Cards (grid)             │ │
│ │ Chart (if applicable)           │ │
│ │ Breakdown Table (if applicable) │ │
│ └─────────────────────────────────┘ │
│                                     │
│ Actions: Copy | Share               │
│                                     │
├─────────────────────────────────────┤
│ Footer (minimal)                    │
└─────────────────────────────────────┘
```

### 2.2 Responsive Breakpoints

| Breakpoint | Width | Behavior |
|---|---|---|
| Mobile | `< 640px` | Single column inputs, stacked cards |
| Tablet | `640–1024px` | 2-col input grid, 2-col result cards |
| Desktop | `> 1024px` | Max width container, 3-col result cards |

### 2.3 Widget Mode Layout

```
┌─────────────────────────────────────┐
│ Widget Title (compact)              │
├─────────────────────────────────────┤
│ Input Section (compact)             │
│ ┌─────────────────────────────────┐ │
│ │ Input Groups (1-col)            │ │
│ └─────────────────────────────────┘ │
│                                     │
│ Results Section                     │
│ ┌─────────────────────────────────┐ │
│ │ Result Cards (stacked)          │ │
│ └─────────────────────────────────┘ │
└─────────────────────────────────────┘
```

---

## 3. Components

### 3.1 Input Components

#### TextInput
- Default: white bg, gray-200 border, rounded-lg
- Focus: blue-500 ring (2px)
- Error: red-500 border + error message below
- Disabled: gray-100 bg, gray-400 text

#### Select
- Same styling as TextInput
- Dropdown with gray-50 bg, shadow-lg
- Selected item: blue-500 text

#### Slider
- Track: gray-200, 8px height
- Fill: blue-500 gradient
- Thumb: white, 20px circle, shadow
- Value label above thumb (optional)

#### RadioGroup
- Horizontal layout for mutually exclusive options
- Selected: blue-500 bg, white text
- Unselected: gray-50 bg, gray-700 text

### 3.2 Display Components

#### ResultCard
```
┌──────────────────────────┐
│ Label (gray-500, 14px)   │
│ Value (mono, 24px, bold)  │
│ Subtitle (gray-400, 12px)│
└──────────────────────────┘
```
- White bg, border, rounded-xl, shadow-sm
- Positive values: emerald-500
- Negative values: red-500
- Neutral: gray-800

#### ResultCardGrid
- 2 columns desktop, 1 column mobile
- Gap: 16px
- Each card: consistent padding (p-6)

#### BreakdownTable
| Column | Width | Content |
|---|---|---|
| Band/Label | 50% | Left-aligned |
| Rate/Value | 25% | Right-aligned |
| Amount | 25% | Right-aligned, monospace |

- Alternating row bg (white/gray-50)
- Header row: gray-100 bg, semibold

### 3.3 Feedback Components

#### SyncingBadge
- Small pill: "Calculating..." with pulsing dot
- Gray-400 text, gray-100 bg
- Used only on calculators with genuine API back-end

#### CopyButton
- Icon-only (clipboard icon)
- Hover: gray-100 bg
- Success: green check icon (2s), then revert

#### Toast
- Bottom-center, max-w-sm
- Success: emerald-500 left border
- Error: red-500 left border
- Auto-dismiss: 3s

---

## 4. Calculator-Specific Patterns

### 4.1 Income Tax Calculator

```
Inputs:
├── Annual Salary (TextInput, £)
├── Country (RadioGroup: England/Scotland/Wales/NI)
├── Frequency (RadioGroup: Annual/Monthly/Weekly)
└── Has Student Loan (Toggle)

Results Grid:
├── Gross Annual
├── Income Tax
├── National Insurance
├── Student Loan Repayment
├── Net Annual ← highlighted
└── Monthly / Weekly equivalents

Chart:
└── Tax breakdown donut (income tax, NI, student loan, net)
```

### 4.2 Stamp Duty Calculator

```
Inputs:
├── Property Value (TextInput, £)
├── Buyer Type (RadioGroup: First-time/Second home/Additional)
├── Country (Select: England/Scotland/Wales/NI)
└── Property Type (Select: Residential/Commercial)

Results Grid:
├── SDLT Amount ← primary result
├── Effective Rate (%)
├── Threshold Breach
└── Total Cost

Chart:
└── Progressive bar showing rate bands
```

### 4.3 FIRE Calculator

```
Inputs:
├── Current Age (TextInput, number)
├── Target Retirement Age (TextInput, number)
├── Current Savings (£)
├── Annual Income (£)
├── Annual Expenses (£)
├── Expected Investment Return (Slider, %)
└── Safe Withdrawal Rate (Slider, default 4%)

Results Grid:
├── FIRE Number ← primary
├── Monthly Savings Required
├── Years to FIRE
├── Coast FIRE Number
├── Net Worth Progress (%)
└── Projected Portfolio at Retirement

Chart:
└── Growth projection line chart
```

### 4.4 Self-Employed Calculator

```
Inputs:
├── Annual Revenue (£)
├── Allowable Expenses (£)
├── Pension Contributions (£)
├── Student Loan Plan (Select)
└── Country (RadioGroup)

Results Grid:
├── Net Profit
├── Income Tax
├── Class 2 NI
├── Class 4 NI
├── Total Tax
└── Take-Home Pay ← primary

Actions:
├── Save Scenario (localStorage)
├── Compare Scenarios (side-by-side)
└── View Breakdown (expandable)

Tabs:
├── Tax Summary | National Insurance | Take-Home
```

---

## 5. Interaction Design

### 5.1 Input Behavior

- **Auto-calculate**: Most calculators update results as user types (debounced 150ms)
- **Explicit calculate**: Complex calculators use a "Calculate" button
- **Real-time validation**: Errors shown on blur, not on every keystroke
- **Smart defaults**: Sensible pre-filled values (e.g., £50,000 salary)

### 5.2 Calculation Feedback

| Calculator Type | Feedback |
|---|---|
| Client-side | Instant (no visible feedback) |
| API-backed | Syncing badge appears during fetch |
| Complex (CGT, IHT) | Brief "Calculating..." state |

### 5.3 Share Flow

1. User clicks "Share"
2. URL with encoded params copied to clipboard
3. Toast: "Link copied to clipboard"

### 5.4 Copy Results Flow

1. User clicks "Copy"
2. Plaintext summary copied (e.g., "UK Income Tax on £50,000: £6,328")
3. Button shows checkmark for 2s
4. Toast: "Results copied"

---

## 6. Accessibility

### 6.1 Requirements

| WCAG Level | Target |
|---|---|
| Color contrast | 4.5:1 minimum for text |
| Focus indicators | Visible on all interactive elements |
| Keyboard navigation | Full app navigable via keyboard |
| Screen reader | Labels on all inputs, alt text on charts |
| Reduced motion | Respect `prefers-reduced-motion` |

### 6.2 Implementation

- All inputs have associated `<label>` elements
- Error messages linked via `aria-describedby`
- Charts have data table fallback
- Syncing badge has `aria-live="polite"`

---

## 7. Performance UX

### 7.1 Loading States

- **Skeleton loaders**: For chart components (Recharts lazy-loaded)
- **No spinners**: Client-side calculations are instant
- **Syncing badge**: Only for genuine API routes

### 7.2 Perceived Performance

- Input fields feel instant (optimistic UI)
- Results appear within 16ms of calculation (single frame)
- Charts render off-screen, slide in when ready

---

## 8. Mobile-Specific Considerations

### 8.1 Input Optimization

- Number inputs use `inputmode="decimal"` for numeric keyboard
- Currency inputs show £ prefix inside input
- Sliders are touch-friendly (44px hit area)

### 8.2 Layout Adaptations

| Element | Mobile Behavior |
|---|---|
| Input grid | Single column |
| Result cards | Stacked vertically |
| Charts | Full width, horizontally scrollable legend |
| Buttons | Full width, 48px height |
| Calculator shell | No side padding reduction |

### 8.3 Gesture Support

- Pull-to-refresh not used (stateless calculations)
- Swipe between tabs (Self-Employed calculator)
- Pinch-to-zoom disabled on charts
