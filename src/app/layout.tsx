import type { Metadata } from 'next'
import Script from 'next/script'
import { DM_Sans, DM_Serif_Display } from 'next/font/google'
import './globals.css'
import { ThemeProvider } from '@/components/ThemeProvider'
import { ThemeToggle } from '@/components/ThemeToggle'
import { MobileNav } from '@/components/ui/MobileNav'
import { PlausibleProvider } from '@/components/PlausibleProvider'
import { ToastProvider } from '@/components/ToastProvider'
import { ErrorBoundary } from '@/components/ErrorBoundary'
import Link from 'next/link'

const dmSans = DM_Sans({
  subsets: ['latin'],
  weight: ['300', '400', '500', '600', '700'],
  style: ['normal', 'italic'],
  variable: '--font-dm-sans',
  display: 'swap',
})

const dmSerifDisplay = DM_Serif_Display({
  subsets: ['latin'],
  weight: ['400'],
  variable: '--font-dm-serif',
  display: 'swap',
})

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  metadataBase: new URL('https://grindstack.io'),
  title: 'GrindStack',
  description: 'Know your numbers. Know what to do next.',
  openGraph: {
    title: 'GrindStack',
    description: 'Know your numbers. Know what to do next.',
    url: 'https://grindstack.io',
    siteName: 'GrindStack',
    locale: 'en_US',
    type: 'website',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'GrindStack',
    description: 'Know your numbers. Know what to do next.',
  },
}

const navLinks = [
  { href: '/tools/fire', label: 'FIRE Tools' },
  { href: '/tools/uk', label: 'UK Tools' },
  { href: '/tools/income', label: 'Freelance' },
  { href: '/tools/debt', label: 'Debt' },
  { href: '/tools/investments', label: 'Invest' },
  { href: '/guides', label: 'Guides' },
  { href: '/pricing', label: 'Pro' },
]

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html lang="en" className={`${dmSans.variable} ${dmSerifDisplay.variable}`}>
      <head />
      <body className="antialiased">
        <ThemeProvider>
        <PlausibleProvider>
        <ToastProvider>
        <ErrorBoundary>
        <Script
          defer
          data-domain={process.env.NEXT_PUBLIC_PLAUSIBLE_DOMAIN ?? 'grindstack.io'}
          src="https://plausible.io/js/script.tagged-events.js"
          strategy="lazyOnload"
        />
        <header
          className="sticky top-0 z-50 bg-surface border-b border-border"
          style={{ borderBottom: '1px solid var(--color-border)' }}
        >
          <nav
            className="max-w-[1280px] mx-auto px-6 h-16 flex items-center justify-between"
            aria-label="Main navigation"
          >
            {/* Logo */}
            <Link
              href="/"
              className="flex items-center gap-2 no-underline"
              aria-label="GrindStack home"
              style={{ textDecoration: 'none' }}
            >
              <svg width="28" height="28" viewBox="0 0 28 28" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
                <path d="M14 3L25.258 23H2.742L14 3Z" fill="var(--color-primary)" />
                <path d="M14 10L20.258 21H7.742L14 10Z" fill="var(--color-accent)" />
              </svg>
              <span
                className="font-serif"
                style={{ fontSize: '20px', color: 'var(--color-text-primary)', letterSpacing: '-0.01em' }}
              >
                GrindStack
              </span>
            </Link>

            {/* Nav Links — desktop */}
            <ul className="hidden md:flex items-center gap-1 list-none m-0 p-0">
              {navLinks.map(({ href, label }) => (
                <li key={href}>
                  <Link
                    href={href}
                    className="nav-link"
                    style={{
                      padding: '6px 12px',
                      borderRadius: '6px',
                      fontSize: '14px',
                      fontWeight: 500,
                      color: 'var(--color-text-secondary)',
                      textDecoration: 'none',
                      fontFamily: 'var(--font-dm-sans), system-ui, sans-serif',
                    }}
                  >
                    {label}
                  </Link>
                </li>
              ))}
              <li>
                <ThemeToggle />
              </li>
            </ul>
            {/* Nav — mobile */}
            <div className="flex items-center md:hidden">
              <MobileNav />
            </div>
          </nav>
        </header>

        <main>{children}</main>
        </ErrorBoundary>
        </ToastProvider>
        </PlausibleProvider>
        </ThemeProvider>
      </body>
    </html>
  )
}