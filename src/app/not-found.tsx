import Link from 'next/link'

export default function NotFound() {
  return (
    <main
      style={{
        fontFamily: 'system-ui, -apple-system, sans-serif',
        height: 'calc(100vh - 64px)',
        textAlign: 'center',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        margin: 0,
        padding: '0 24px',
        background: 'var(--color-background, #fff)',
        color: 'var(--color-text-primary, #000)',
      }}
    >
      <div
        style={{
          display: 'inline-block',
          margin: '0 20px',
          paddingRight: 23,
          fontSize: 24,
          fontWeight: 500,
          verticalAlign: 'top',
        }}
      >
        404
      </div>
      <div style={{ display: 'inline-block' }}>
        <h2
          style={{
            fontSize: 14,
            fontWeight: 400,
            lineHeight: '28px',
            margin: 0,
          }}
        >
          This page could not be found.
        </h2>
      </div>
      <div style={{ marginTop: 32 }}>
        <Link
          href="/"
          style={{ color: 'var(--color-primary)', textDecoration: 'underline' }}
        >
          ← Back to home
        </Link>
      </div>
    </main>
  )
}
