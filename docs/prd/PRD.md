# HustleCalc / GrindStack — Product Requirements Document

> **Version:** 1.0 | **Status:** Active Development | **Last Updated:** 2026-05-12

---

## 1. Product Overview

### Product Name
**HustleCalc** (consumer-facing) / **GrindStack** (B2B/partner-facing)

### One-Line Description
UK-focused financial calculator micro-SaaS providing instant, accurate take-home pay, tax, and investment calculations without sign-up or account creation.

### Target Users
- **Primary:** UK employees, self-employed individuals, contractors, freelancers
- **Secondary:** Small business owners comparing business structures (sole trader vs limited)
- **Tertiary:** Financial advisors, accountants referencing tax calculations
- **B2B:** Partner websites embedding calculators via widget iframe

### Core Value Proposition
- **Speed:** Instant client-side calculations — no server roundtrip, no loading spinners
- **Accuracy:** Uses real HMRC-derived tax rates and bands, updated per tax year
- **Coverage:** 94 calculators covering UK tax, NI, investments, FIRE, mortgages, and more
- **No friction:** No accounts, no sign-up, no email capture — calculators work immediately
- **Embeddable:** Partner sites can embed any calculator via `/widget/[slug]`

---

## 2. Market Context

### UK Calculator Landscape
- **Gov.uk tools:** Accurate but ugly, slow, no mobile UX
- **Top salary calculators:** ByteTax, Reed, Totaljobs — generic, ad-heavy, no depth
- **Accounting firm tools:** Deloitte/PwC free tools — gated, limited scope
- **Gap:** Fast, beautiful, comprehensive UK financial tools — underserved

### Competitive Positioning
| Competitor | Speed | Accuracy | UX | Coverage | No Sign-up |
|---|---|---|---|---|---|
| Gov.uk | Slow | High | Poor | Narrow | Yes |
| Reed/Totaljobs | Medium | Medium | Average | Narrow | Yes |
| ByteTax | Fast | High | Good | Medium | Yes |
| GrindStack | **Instant** | **High** | **Excellent** | **Comprehensive** | **Yes** |

---

## 3. User Segments & Use Cases

### Segment A: Employees (Salaried)
**Use cases:**
- "What is my actual hourly rate after tax and commute?"
- "What do I take home monthly on a £50k salary?"
- "How much does a £3k pay rise actually add monthly?"
- "Am I overpaying tax via my tax code?"

**Key calculators:** Take-Home Pay, Salary to Hourly, Tax Code Checker, PAYE, Net to Gross

### Segment B: Self-Employed / Contractors
**Use cases:**
- "Should I operate as sole trader or limited company?"
- "How much tax do I owe on £80k profit?"
- "What can I claim as allowable expenses?"
- "Do I owe Class 2 and Class 4 NIC?"

**Key calculators:** Self-Employed Tax, Sole Trader vs Limited, National Insurance, Expenses Calculator

### Segment C: Investors / Property Owners
**Use cases:**
- "What's my CGT bill on shares sold?"
- "What is rental yield on a £250k property?"
- "How does my salary affect dividend tax?"
- "What's my IHT liability on estate?"

**Key calculators:** Capital Gains Tax, Dividend Tax, Rental Yield, Inheritance Tax, Savings Interest

### Segment D: FIRE Seekers
**Use cases:**
- "When can I retire if I save £30k/year?"
- "What is my Coast FIRE number?"
- "How much do I need to Barista FIRE?"

**Key calculators:** FIRE Calculator, Coast FIRE, Barista FIRE, Fat FIRE, Compound Interest

### Segment E: B2B Partners
**Use cases:**
- "Embed GrindStack's stamp duty calculator on our property site"
- "White-label take-home calculator on our recruitment platform"

**Key features:** Widget embeds, API access, potential white-labelling

---

## 4. Product Principles

1. **Instant results** — No loading states for basic calculations. Server roundtrips eliminated where client-side computation is possible.
2. **No account required** — Every calculator works immediately. Optional email for waitlists only.
3. **Honest accuracy** — Show tax bands, explain deductions. No misleading "your take-home is £X" without context.
4. **Mobile-first** — Financial tools are often used on phones during commutes or job changes.
5. **Fast to embed** — Partner sites add one `<iframe>` or script tag, no integration effort.
6. **Professional but approachable** — Clean, credible design. Not gamified, not corporate.

---

## 5. Feature Roadmap

### Phase 1 — MVP (Complete ✓)
- [x] 94 calculators (66 UK, 28 general financial)
- [x] Real-time client-side computation for common calculations
- [x] UK tax year 2026-27 data
- [x] Mobile-responsive design
- [x] Calculator comparison/scenario tools
- [x] Syncing indicators on server-computed routes

### Phase 2 — B2B / Embedding (In Progress)
- [x] Widget embed via `/widget/[slug]`
- [x] Embed domain allowlisting
- [x] `ALLOWED_EMBED_DOMAINS` configuration
- [x] `CORS_ALLOWED_ORIGINS` for partner API calls
- [ ] Partner dashboard (future)
- [ ] White-labelling (future)

### Phase 3 — Auth / Personalization (Future)
- [ ] User accounts (save scenarios)
- [ ] Historical calculations
- [ ] Personal tax dashboard
- [ ] Auto-updates when tax bands change

### Phase 4 — Distribution (Future)
- [ ] SEO-optimised calculator pages
- [ ] Organic search traffic capture
- [ ] Content marketing (tax explained guides)
- [ ] Referral program

---

## 6. Non-Goals (Explicitly Excluded)

- **No account creation for basic use** — Every calculation works without login
- **No advertising** — Clean, professional experience
- **No UK pension projections** — Separate product territory (workplace pensions)
- **No investment advice** — Calculators inform, they do not advise
- **No accounting software integration** — Pure calculator tool

---

## 7. Success Metrics

| Metric | Target |
|---|---|
| Calculator load time (client-side) | < 50ms |
| Calculator load time (API-backed) | < 200ms |
| UK calculator coverage | 66 (complete) |
| General financial coverage | 28 |
| Embed support | `/widget/[slug]` |
| Mobile usability | 100% (responsive) |
| Tax year accuracy | Updated per Budget |
| Bounce rate (calculator pages) | < 40% |

---

## 8. Pricing Model

| Tier | Price | Features |
|---|---|---|
| **Free** | £0 | All calculators, no account needed, standard embed |
| **Pro** (future) | £5/mo | Saved scenarios, historical tracking, priority support |
| **B2B** (future) | Custom | White-label, API access, SLA, volume embed |

---

## 9. Technical Constraints

- Tax calculations must reflect current HMRC rates and bands for the active tax year
- All UK country variations (England, Scotland, Wales, Northern Ireland) must be supported
- Embed must work on HTTP and HTTPS partner sites
- No user data stored without explicit consent
- API rate limiting: 100 req/min per IP

---

## 10. Open Questions

1. **Tax year update process** — Who approves rate changes? Automated PR or manual?
2. **Scotland devolution** — Scottish tax bands change with each Budget; update SLA?
3. **API for B2B** — Is there appetite for `/api/calculate` endpoint with API key?
4. **Monetization timing** — When to introduce Pro tier? Before or after traffic threshold?
