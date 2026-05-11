'use client'

export default function ErrorPage({ error, reset }: { error?: Error; reset?: () => void }) {
  return (
    <main style={{ maxWidth: 600, margin: '0 auto', padding: '4rem 2rem', fontFamily: 'system-ui' }}>
      <h1 style={{ fontSize: '2rem', marginBottom: '1rem' }}>Something went wrong</h1>
      <p style={{ color: '#666' }}>An unexpected error occurred. Please try again.</p>
      {process.env.NODE_ENV === 'development' && error?.message && (
        <pre style={{ marginTop: '1rem', padding: '1rem', background: '#f5f5f5', overflow: 'auto' }}>
          {error.message}
        </pre>
      )}
    </main>
  )
}
