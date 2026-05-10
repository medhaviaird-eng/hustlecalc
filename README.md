# GrindStack

A financial calculator platform for Gen Z and hustle-culture users. Built with Next.js 14, TypeScript, and Tailwind CSS.

## Quick Start

### Option 1: Local (Node.js)
```bash
npm install
npm run dev
```

### Option 2: Docker
```bash
docker-compose up
```

Open [http://localhost:3000](http://localhost:3000) to start calculating.

## Staging Environment

A staging environment mirrors production for pre-deployment testing:

- **URL:** `https://staging.hustlecalc.com` (configure in Vercel dashboard)
- **Env file:** `.env.staging.example` — copy to `.env.staging.local`
- **Environment variables:** Set in Vercel dashboard → Project → Environment Variables → staging

### Vercel Deployment Setup

1. In Vercel dashboard, create a staging environment under your project
2. Add environment variables matching `.env.staging.example`:
   - `NEXT_PUBLIC_APP_URL=https://staging.hustlecalc.com`
   - `NEXT_PUBLIC_PLAUSIBLE_DOMAIN=hustlecalc.com`
   - Stripe keys (same as production for full integration testing)
3. Deploy with `vercel --environment=staging` or via Git branch

## Tech Stack

- **Framework:** Next.js 14 (App Router)
- **Language:** TypeScript (strict mode)
- **Styling:** Tailwind CSS
- **Charts:** Recharts
- **Screenshot:** html2canvas

## Project Structure

```
src/
  app/          # Next.js App Router pages
  components/   # Reusable UI components
  lib/          # Utility functions and helpers
  types/        # TypeScript type definitions
```

## Scripts

| Command | Description |
|----------|-------------|
| `npm run dev` | Start development server |
| `npm run build` | Build for production |
| `npm run start` | Start production server |
| `npm run lint` | Run ESLint |
| `npm run typecheck` | Run TypeScript type checking |