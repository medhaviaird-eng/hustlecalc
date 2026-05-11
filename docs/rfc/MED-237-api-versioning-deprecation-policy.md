# RFC: API Versioning & Deprecation Policy

**Status:** Draft
**Author:** CTO
**Created:** 2026-05-11
**Issue:** MED-237

---

## 1. Context

HustleCalc currently exposes ~20 API routes (uk-tax, stripe, calculations, waitlist). No versioning scheme exists — all endpoints live at `/api/{service}/{resource}`. Before monetisation and third-party integrations, we need a clear versioning contract.

Goals:
- Enable backward-compatible changes without breaking existing consumers
- Give consumers adequate warning before breaking changes
- Keep implementation simple (Next.js App Router)

---

## 2. Versioning Strategy

### 2.1 Approach: URL Path Versioning

| Strategy | Pros | Cons |
|---|---|---|
| **URL path (`/api/v1/...`)** | Explicit, easy to test, works with CDNs/proxies | URL churn on every major version |
| Header (`Accept: application/vnd.hustlecalc.v1+json`) | Cleaner URLs | Consumer friction, harder to test in browser |
| Date-based (`/api/2024-01-01/...`) | Reflects policy freeze date | Ambiguous for consumers |

**Decision: URL path versioning (`/api/v1/`)**

Rationale: Simple, universal, works out-of-the-box with Next.js route groups. The churn cost is acceptable for a pre-launch product with no committed external consumers yet.

### 2.2 Version Lifecycle

```
Draft → Active → Deprecated → Sunset
```

- **Draft** (`/api/v{N+1}/`) — Not yet stable. May change without notice. No SLA.
- **Active** (`/api/v{N}/`) — Stable. Backward-compatible changes only. 12-month support window.
- **Deprecated** — Announced breaking change pending. Minimum 90-day notice. Warning header: `X-API-Warning: deprecated`.
- **Sunset** — Removed from codebase. Returns `410 Gone`.

### 2.3 Initial Version: v1

Current unversioned routes become `v1`. A route migration at the Next.js level redirects `/api/` → `/api/v1/` and adds `X-API-Warning` if a newer version exists.

```typescript
// src/app/api/v1/[...slug]/route.ts  (catch-all at version root)
export async function GET(req: NextRequest) {
  // redirect /api/uk-tax/income-tax → /api/v1/uk-tax/income-tax with same query params
  // add X-API-Warning if v2 exists
}
```

---

## 3. Backward Compatibility Rules

### 3.1 additive-only Changes (Always Safe)

| Change | Example |
|---|---|
| Add new optional query/body params | `{ income: 50000, newField: "x" }` |
| Add new response fields | `GET /api/v1/uk-tax/income-tax` gains `effectiveRate` |
| Add new endpoints | New `/api/v1/uk-tax/lifetime-isa` |
| Relax validation | Accept `country: "england"` and `"England"` (case-insensitive) |

### 3.2 Breaking Changes (Require Major Version Bump)

| Change | Requires |
|---|---|
| Remove or rename a field | New major version |
| Change field type (`string` → `number`) | New major version |
| Change semantics (`grossAnnual` now means net) | New major version |
| Remove an endpoint | New major version |
| Change authentication requirements | New major version |
| Tighten validation (reject previously accepted input) | New major version |

### 3.3 Response Contract

Responses must include a `meta` block for consumer debugging:

```json
{
  "meta": {
    "version": "v1",
    "calculatedAt": "2026-05-11T10:00:00Z"
  },
  "data": { ... }
}
```

---

## 4. Deprecation Policy

### 4.1 Announcement Requirements

When deprecating an endpoint or field:

1. Add `Deprecation` and `Link` response headers:
   ```
   Deprecation: true
   Link: <https://hustlecalc.com/api/v2/changelog>; rel="deprecation-notice"
   X-API-Sunset: Sat, 01 Aug 2026 00:00:00 GMT
   ```
2. Add `X-API-Warning` response header (informal, for clients that don't parse Deprecation):
   ```
   X-API-Warning: This endpoint is deprecated. Migrate to /api/v2/uk-tax/income-tax by 2026-08-01.
   ```
3. Add a `deprecated` field to the response body alongside the data.

### 4.2 Sunset Timeline

- **Minimum notice:** 90 days between deprecation announcement and sunset
- **Sunset response:** `410 Gone` with JSON body `{ error: "Gone", message: "...", migrateTo: "/api/v2/..." }`

### 4.3 Proactive Outreach

For third-party integrations (when Stripe webhooks or API keys are issued):
- Email registered consumers at deprecation time
- Dashboard notice in any admin panel we build

---

## 5. Stripe Webhook Special Case

Stripe webhooks are versioned by Stripe, not by us. Our webhook endpoint should:
- Always accept the Stripe-verified payload
- Forward version information in internal logging
- Be covered by the same deprecation timeline if we ever need to change our own handler contract

---

## 6. Implementation Checklist

When v2 is released (future):

- [ ] Create `/src/app/api/v1/` route group (current routes)
- [ ] Create `/src/app/api/v2/` route group (new versions)
- [ ] Add `meta.version` to all v1 and v2 responses
- [ ] Add deprecation headers to v1 when v2 is active
- [ ] Document changelog at `/api/v2/changelog`
- [ ] Set calendar reminder for v1 sunset at 90-day mark

---

## 7. Open Questions

1. **Do we version the frontend API routes separately from Stripe/webhook routes?** Yes — Stripe webhooks use their own versioning; internal calculator routes use `/api/vN/`.
2. **Do we need a `/api/changelog` endpoint?** Yes, as a static JSON file or Next.js route at `/api/vN/changelog`.
3. **When do we bump to v2?** When any breaking change is needed — likely tied to the Pro tier launch or Stripe billing changes.

---

*This RFC should be reviewed by the CEO before implementation.*
