"use client";
import { useState } from 'react';
import Link from 'next/link';

const navLinks = [
  { href: '/tools/fire', label: 'FIRE Tools' },
  { href: '/tools/uk', label: 'UK Tools' },
  { href: '/tools/income', label: 'Freelance' },
  { href: '/tools/debt', label: 'Debt' },
  { href: '/tools/investments', label: 'Invest' },
  { href: '/guides', label: 'Guides' },
];

export function MobileNav() {
  const [open, setOpen] = useState(false);
  return (
    <div className="relative">
      <button
        onClick={() => setOpen(!open)}
        aria-label="Toggle menu"
        aria-expanded={open}
        className="p-2 rounded-md hover:bg-primary/10 transition-colors"
        style={{ color: 'var(--color-text-secondary)' }}
      >
        {open ? (
          <svg width="20" height="20" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
            <path d="M4 4L16 16M16 4L4 16" />
          </svg>
        ) : (
          <svg width="20" height="20" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
            <path d="M3 6h14M3 10h14M3 14h14" />
          </svg>
        )}
      </button>
      {open && (
        <div
          className="absolute right-0 top-full mt-2 bg-surface border rounded-xl shadow-xl py-2 min-w-[200px] z-50"
          style={{ borderColor: 'var(--color-border)' }}
        >
          {navLinks.map(({ href, label }) => (
            <Link
              key={href}
              href={href}
              onClick={() => setOpen(false)}
              className="block px-4 py-2 text-sm hover:bg-primary/10 transition-colors"
              style={{ color: 'var(--color-text-secondary)', textDecoration: 'none' }}
            >
              {label}
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
