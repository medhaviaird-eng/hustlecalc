'use client'
export default function ErrorPage({ error, reset }: { error?: Error; reset?: () => void }) {
  return (
    <main style={{ maxWidth: 600, margin: '0 auto', padding: '4rem 2rem', fontFamily: 'system-ui' }}>
      <h1 style={{ fontSize: '2rem', marginBottom: '1rem' }}>Something went wrong</h1>
      <p style={{ color: 'var(--color-text-secondary)' }}>An unexpected error occurred. Please try again.</p>
      {error?.message && (
        <pre style={{ marginTop: '1rem', padding: '1rem', background: 'var(--color-surface)', borderRadius: 8, overflow: 'auto' }}>{error.message}</pre>
      )}
      {reset && (
        <button
          onClick={reset}
          style={{ marginTop: '1.5rem', padding: '0.5rem 1rem', cursor: 'pointer' }}
        >
          Try again
        </button>
      )}
    </main>
  )
}
