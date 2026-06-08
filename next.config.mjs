/** @type {import('next').NextConfig} */
const nextConfig = {
  output: process.env.DEPLOY === 'true' ? 'standalone' : undefined,
  typescript: {
    ignoreBuildErrors: true,
  },
  eslint: {
    ignoreDuringBuilds: true,
  },
  experimental: {
    optimizePackageImports: ["recharts"],
    // Enable nonce generation for CSP — required for unsafe-inline removal
    nonce: true,
  },
  // CSP is handled by middleware.ts to support dynamic frame-ancestors for /embed/ and /widget/
  // Security headers below cover non-CSP headers for static file routes that bypass middleware
  async headers() {
    return [
      {
        source: '/(.*)',
        headers: [
          { key: 'X-Content-Type-Options', value: 'nosniff' },
          { key: 'Strict-Transport-Security', value: 'max-age=31536000; includeSubDomains' },
          { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
          { key: 'X-Frame-Options', value: 'DENY' },
          { key: 'Cross-Origin-Resource-Policy', value: 'same-origin' },
        ],
      },
    ];
  },
};

export default nextConfig;
