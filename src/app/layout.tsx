import type { Metadata } from 'next'
import Script from 'next/script'
import './globals.css'
import { ThemeProvider } from '@/components/ThemeProvider'
import { ThemeToggle } from '@/components/ThemeToggle'
import { MobileNav } from '@/components/ui/MobileNav'
import { PlausibleProvider } from '@/components/PlausibleProvider'
import { ToastProvider } from '@/components/ToastProvider'
import { ErrorBoundary } from '@/components/ErrorBoundary'
import Link from 'next/link'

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
    <html lang="en">
      <head>
        {/* Google Fonts */}
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          href="https://fonts.googleapis.com/css2?family=DM+Sans:ital,opsz,wght@0,9..40,300;0,9..40,400;0,9..40,500;0,9..40,600;0,9..40,700;1,9..40,400&family=DM+Serif+Display&display=swap"
          rel="stylesheet"
        />
      </head>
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
            className="max-w-4xl mx-auto px-6 h-16 flex items-center justify-between"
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
                <path d="M14 3L25.258 23H2.742L14 3Z" fill="#0F4C5C" />
                <path d="M14 10L20.258 21H7.742L14 10Z" fill="#C9A84C" />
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
                      fontFamily: "'DM Sans', system-ui, sans-serif",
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
