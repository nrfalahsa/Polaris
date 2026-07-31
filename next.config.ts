import type { NextConfig } from "next";
import createNextIntlPlugin from 'next-intl/plugin';

const withNextIntl = createNextIntlPlugin('./i18n/request.ts');

const nextConfig: NextConfig = {
  images: {
    formats: ['image/avif', 'image/webp'],
  },
  async headers() {
    // Content-Security-Policy is intentionally NOT set here anymore — it
    // now needs a fresh nonce per request (so Next.js's internally-injected
    // hydration scripts can run without 'unsafe-inline'), which a static
    // next.config.ts header can't provide. See proxy.ts for the dynamic CSP.
    return [
      {
        source: '/((?!api/sandbox).*)',
        headers: [
          { key: 'X-Frame-Options', value: 'DENY' },
          { key: 'X-Content-Type-Options', value: 'nosniff' },
          { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
          { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=()' },
          { key: 'X-DNS-Prefetch-Control', value: 'on' },
        ],
      },
    ];
  },
  // Dev-only: lets you load the dev server from another device on your LAN
  // (e.g. testing on a phone) by hitting this machine's LAN IP directly.
  // Has zero effect on `next build`/`next start` (production). Add your
  // machine's LAN IP here (e.g. '192.168.1.23') if you need that; leave
  // empty otherwise.
  allowedDevOrigins: [],
};

export default withNextIntl(nextConfig);
