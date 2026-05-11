export default function ErrorPage({ statusCode }: { statusCode?: number }) {
  return (
    <html lang="en">
      <body style={{ fontFamily: 'system-ui', display: 'flex', alignItems: 'center', justifyContent: 'center', height: '100vh', margin: 0 }}>
        <div style={{ textAlign: 'center' }}>
          <h1 style={{ fontSize: '3rem', margin: '0.5rem 0' }}>{statusCode || 500}</h1>
          <p style={{ color: '#666' }}>
            {statusCode ? `Page not found` : 'Something went wrong'}
          </p>
        </div>
      </body>
    </html>
  )
}
