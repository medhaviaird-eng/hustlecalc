# Plausible Analytics — Setup & Access

## Site Configuration

**Domain:** `grindstack.io`

Set via environment variable:
```
NEXT_PUBLIC_PLAUSIBLE_DOMAIN=grindstack.io
```
(Already configured in `.env.local`)

**Script:** `https://plausible.io/js/script.tagged-events.js`
(Privacy-friendly, GDPR-compliant, no cookies)

## Dashboard Access

1. Log in at [https://plausible.io](https://plausible.io)
2. Site: `grindstack.io`
3. Shared access should be granted by the account owner

## Custom Events Tracked

| Event | Trigger | Props |
|-------|---------|-------|
| `Pageview` | Every route change | — |
| `Calculator Used` | On calculator page mount (once per session) | `slug` |
| `Pro Upgrade Clicked` | Clicking "Upgrade to Pro" on PremiumGate/paywall | `calculator` |
| `Pro Upgrade Success` | Stripe checkout success page | — |
| `Button Click` | Various CTA buttons | `label`, `context` |

## Goals to Configure in Plausible Dashboard

1. **Calculator Usage** — Goal filter: Event name = `Calculator Used`
2. **Pro Conversions** — Goal filter: Event name = `Pro Upgrade Clicked`
3. **Successful Upgrades** — Goal filter: Event name = `Pro Upgrade Success`

## Verification (localhost)

1. Open DevTools → Network tab
2. Visit any calculator page
3. Confirm requests to `plausible.io/api/event`
4. Check Console for `plausible is not defined` errors (should be none)

## Local Development

Plausible works on localhost without extra config (the script gracefully skips if not in production). No data is sent to Plausible when `NEXT_PUBLIC_PLAUSIBLE_DOMAIN` is not set (defaults to `grindstack.io`).

To test with real tracking locally, add your local domain to the Plausible site settings.
