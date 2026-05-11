/** @type {import('next').NextConfig} */
const nextConfig = {
  output: process.env.DEPLOY === 'true' ? 'standalone' : undefined,
  experimental: {
    // Tree-shake and code-split recharts for smaller bundle
    optimizePackageImports: ["recharts"],
  },
  // Note: standalone output is set to true when DEPLOY=true env var is set.
  // Without it, Next.js App Router renders all pages including /404 and /500
  // as static pages, which triggers the '<Html> should not be imported' error
  // when it uses the Pages Router _error component that imports Html.
  async headers() {
    return [
      {
        // Embed routes — allow framing from same origin only (partner sites use /widget/ for dynamic framing)
        // MUST come before /(.*) — Next.js applies first matching source
        source: '/embed/:slug*',
        headers: [
          { key: 'X-Content-Type-Options', value: 'nosniff' },
          { key: 'X-Frame-Options', value: 'SAMEORIGIN' },
          { key: 'Strict-Transport-Security', value: 'max-age=31536000; includeSubDomains; preload' },
          { key: 'X-XSS-Protection', value: '1; mode=block' },
          { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
          { key: 'Cross-Origin-Opener-Policy', value: 'same-origin' },
          { key: 'Cross-Origin-Embedder-Policy', value: 'require-corp' },
          { key: 'Cross-Origin-Resource-Policy', value: 'same-origin' },
          {
            key: 'Content-Security-Policy',
            value: [
              "default-src 'self'",
              "script-src 'self' 'unsafe-inline' https://plausible.io",
              "style-src 'self' 'unsafe-inline'",
              "img-src 'self' data: https:",
              "font-src 'self'",
              "connect-src 'self' https://plausible.io",
              "frame-ancestors 'self'",
              "base-uri 'self'",
              "form-action 'self'",
            ].join('; '),
          },
          {
            key: 'Permissions-Policy',
            value: [
              "camera=()",
              "microphone=()",
              "geolocation=()",
              "payment=()",
              "usb=()",
              "vr=()",
              "xr=()",
              "interest-cohort=()",
            ].join(', '),
          },
        ],
      },
      {
        source: '/(.*)',
        headers: [
          { key: 'X-Content-Type-Options', value: 'nosniff' },
          { key: 'X-Frame-Options', value: 'DENY' },
          { key: 'Strict-Transport-Security', value: 'max-age=31536000; includeSubDomains; preload' },
          { key: 'X-XSS-Protection', value: '1; mode=block' },
          { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
          {
            key: 'Content-Security-Policy',
            // No external CDNs — all assets bundled or self-hosted
            // 'unsafe-inline' required for JSON-LD <script> blocks (statically generated FAQ schema)
            // 'strict-dynamic' not used — Next.js handles nonce generation per request
            value: [
              "default-src 'self'",
              "script-src 'self' 'unsafe-inline' 'unsafe-eval' https://plausible.io",
              "style-src 'self' 'unsafe-inline'",
              "img-src 'self' data: https:",
              "font-src 'self'",
              "connect-src 'self' https://plausible.io",
              "frame-ancestors 'none'",
              "base-uri 'self'",
              "form-action 'self'",
            ].join('; '),
          },
          {
            // Restrict browser features we don't use — calculators don't need camera, mic, geolocation, etc.
            key: 'Permissions-Policy',
            value: [
              "camera=()",
              "microphone=()",
              "geolocation=()",
              "payment=()",
              "usb=()",
              "vr=()",
              "xr=()",
              "interest-cohort=()",
            ].join(', '),
          },
        ],
      },
    ];
  },
};

export default nextConfig;
