# HustleCalc / GrindStack — Application Flow

> **Version:** 1.0 | **Status:** Active | **Last Updated:** 2026-05-12

---

## 1. User Flows

### 1.1 Anonymous Calculator User (Primary Flow)

```
Landing Page (/)
    │
    ├── Category Navigation
    │   ├── UK Taxation
    │   ├── UK Self-Employment
    │   ├── UK Benefits
    │   ├── UK Property
    │   ├── FIRE
    │   └── General Finance
    │
    └── Calculator Page (/uk-[slug] or /[slug])
        │
        ├── Input Form
        │   └── Real-time validation
        │
        ├── Calculate (client-side)
        │   └── Instant results display
        │
        └── Actions
            ├── Copy results to clipboard
            ├── Share link (URL params encode inputs)
            └── Embed widget (if applicable)
```

### 1.2 Partner Embed Flow

```
Partner Site
    │
    └── <iframe src="https://hustlecalc.com/widget/[slug]?embed=partner.com">
            │
            ├── Middleware validates embed domain
            │   └── CSP frame-ancestors allows partner.com
            │
            └── Widget renders in isolated frame
                └── Full calculator functionality
                └── No header/navigation (widget mode)
```

### 1.3 API Consumer Flow (B2B)

```
Partner Backend
    │
    └── POST /api/uk-tax/[route]
            │
            ├── Rate limit check (100/min per IP)
            │
            ├── CORS validation (origin must be allowlisted)
            │
            ├── Zod schema validation
            │
            └── Response
                ├── 200: { headers, body }
                ├── 400: { error: "Invalid JSON body" }
                └── 429: { error: "Too many requests" }
```

### 1.4 Waitlist Flow

```
Homepage Footer
    │
    └── Email Input → POST /api/waitlist
            │
            ├── Email validation
            │
            ├── Store in-memory (Array)
            │
            └── Success: "You're on the list!"
```

---

## 2. Page Hierarchy

### 2.1 Public Pages

| Route | Purpose | Auth |
|---|---|---|
| `/` | Homepage + category grid | None |
| `/uk-[slug]` | UK calculator pages (66) | None |
| `/[slug]` | General calculator pages (28) | None |
| `/widget/[slug]` | Embeddable widget | None |
| `/embed/[slug]` | Alternative embed route | None |

### 2.2 API Routes

| Route | Method | Purpose |
|---|---|---|
| `/api/uk-tax/[route]` | POST | Tax calculations (15 routes) |
| `/api/uk-tax` | GET | Health check |
| `/api/stripe/webhook` | POST | Payment webhooks |
| `/api/stripe/checkout` | POST | Create checkout session |
| `/api/waitlist` | POST | Email capture |

---

## 3. Information Architecture

### 3.1 Calculator Page Structure

```
Page
├── <head>
│   ├── <title> [Calculator Name] — HustleCalc </title>
│   └── <meta name="description"> [Calculator description]
│
├── Navigation (shared header)
│   ├── Logo → /
│   ├── Category links
│   └── Embed button
│
├── Calculator Shell (<CalculatorShell>)
│   ├── Breadcrumb
│   │
│   ├── Calculator Component ([Uk][Name]Calculator)
│   │   ├── Input Fields
│   │   │   └── Real-time validation + error messages
│   │   │
│   │   ├── Calculate Button (or auto-calculate)
│   │   │
│   │   └── Results Section
│   │       ├── Result Cards (styled per result type)
│   │       ├── Chart (if applicable — lazy-loaded Recharts)
│   │       └── Breakdown table (if applicable)
│   │
│   └── <CalculatorActions>
│       ├── Page title + meta update
│       ├── Analytics event log
│       └── Copy-to-clipboard
│
└── Footer (minimal)
```

### 3.2 Input → Output Data Flow

```
User Input
    │
    ├── Validate against Zod schema (client-side)
    │
    ├── Encode to URL params (shareable links)
    │
    ├── Compute
    │   ├── Client-side (uk-tax-engine.ts) — instant
    │   └── API route (complex calculations) — syncing badge
    │
    └── Display
        ├── ResultCard component
        ├── Recharts (lazy-loaded on mount)
        └── Copy-able summary text
```

---

## 4. Widget Embed Flow (Detailed)

### 4.1 Embed URL Construction

```
https://hustlecalc.com/widget/[slug]?embed=[partner-domain]
```

### 4.2 Embed Validation Steps

```
1. Middleware extracts `embed` query param
2. Validate domain structure (no IPs, no bare hostnames)
3. Check against ALLOWED_EMBED_DOMAINS env var
   ├── If env var empty → allow any structurally safe domain
   └── If env var set → must match
4. Set CSP frame-ancestors to allow embedding domain
5. Pass embed domain to page for display/tracking
```

### 4.3 Widget Isolation

- No shared cookies with main site
- No navigation header in widget mode
- Standalone document context
- Resize-aware (100% width of container)

---

## 5. URL Param Schema

### 5.1 Calculator State Encoding

Inputs are encoded as URL search params for shareability:

```
/uk-income-tax-calculator?salary=50000&country=england&frequency=annual
```

### 5.2 Validation

- All params are strings
- Server-side validation via Zod schema on load
- Invalid params → defaults applied, no crash
- Decoding happens in calculator component `useEffect`

---

## 6. Scenario Persistence (LocalStorage)

### 6.1 Saved Scenarios

Some calculators support saving multiple scenarios for comparison:

| Key | Calculator | Format |
|---|---|---|
| `hustlecalc-selfemployed-scenarios` | Self-Employed | JSON array |
| `uk_bonus_scenarios` | Bonus Calculator | JSON array |

### 6.2 Scenario Object Shape

```typescript
interface Scenario {
  id: string;
  name: string;
  inputs: Record<string, number | string>;
  outputs: Record<string, number>;
  createdAt: string; // ISO timestamp
}
```

---

## 7. Error States

### 7.1 Client-Side Validation Errors

- Red border on invalid input fields
- Inline error message below field
- Calculate button disabled until valid

### 7.2 API Errors

| Status | Display | Action |
|---|---|---|
| 400 | "Invalid input" toast | User corrects inputs |
| 429 | "Too many requests" + countdown | Wait and retry |
| 500 | "Something went wrong" + retry | Retry button |

### 7.3 Empty/Loading States

- Skeleton loaders for lazy-loaded charts
- No spinners for client-side calculations (instant)
- Syncing badge animation for API-backed calculations

---

## 8. Analytics Events

### 8.1 Tracked Events

| Event | When | Data |
|---|---|---|
| `calculator_view` | Page load | slug, category |
| `calculator_compute` | Result computed | slug, inputs, outputs |
| `calculator_copy` | Copy button clicked | slug |
| `calculator_share` | Share URL generated | slug |
| `widget_embed` | Widget loaded | slug, embed_domain |

### 8.2 Implementation

- Events sent to Plausible analytics (CDN)
- No PII stored
- Client-side only (no server-side event tracking)
