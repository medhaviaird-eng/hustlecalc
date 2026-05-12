import type { Config } from 'tailwindcss'

const config: Config = {
  content: [
    './src/pages/**/*.{js,ts,jsx,tsx,mdx}',
    './src/components/**/*.{js,ts,jsx,tsx,mdx}',
    './src/app/**/*.{js,ts,jsx,tsx,mdx}',
  ],
  theme: {
    extend: {
      colors: {
        primary: '#0F4C5C',
        accent: '#C9A84C',
        bg: '#F7F5F2',
        surface: '#FFFFFF',
        'text-primary': '#1A1A2E',
        'text-secondary': '#5C6B7A',
        border: '#E2DDD8',
        success: '#27AE60',
        warning: '#D97706',
        error: '#C0392B',
      },
      fontFamily: {
        serif: ['DM Serif Display', 'Georgia', 'serif'],
        sans: ['DM Sans', 'system-ui', 'sans-serif'],
      },
      fontSize: {
        '2xs': '12px',
        xs: '14px',
        sm: '16px',
        base: '18px',
        lg: '20px',
        xl: '24px',
        '2xl': '32px',
        '3xl': '48px',
        '4xl': '64px',
        'heading-1': 'clamp(32px, 5vw, 48px)',
        'heading-2': 'clamp(24px, 3vw, 32px)',
        'heading-3': '20px',
      },
      spacing: {
        '4.5': '18px',
        '18': '72px',
        '22': '88px',
      },
      maxWidth: {
        calc: '960px',
        container: '1280px',
        calculator: '1400px',
        wide: '1536px',
      },
      boxShadow: {
        card: '0 4px 24px rgba(0,0,0,0.08)',
        'card-subtle': '0 2px 8px rgba(0,0,0,0.04)',
        input: '0 0 0 3px rgba(15,76,92,0.1)',
      },
      borderRadius: {
        card: '12px',
        input: '8px',
      },
      keyframes: {
        'count-up': {
          '0%': { opacity: '0', transform: 'translateY(8px)' },
          '100%': { opacity: '1', transform: 'translateY(0)' },
        },
        'slide-up': {
          '0%': { opacity: '0', transform: 'translateY(20px)' },
          '100%': { opacity: '1', transform: 'translateY(0)' },
        },
        'fade-in': {
          '0%': { opacity: '0' },
          '100%': { opacity: '1' },
        },
        'hover-lift': {
          '0%': { transform: 'translateY(0)' },
          '100%': { transform: 'translateY(-2px)' },
        },
      },
      animation: {
        'count-up': 'count-up 800ms ease-out forwards',
        'slide-up': 'slide-up 400ms ease-out forwards',
        'fade-in': 'fade-in 300ms ease-out forwards',
        'hover-lift': 'hover-lift 200ms ease-out forwards',
      },
    },
  },
  plugins: [],
}

export default config