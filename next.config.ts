import type { NextConfig } from 'next'
import createNextIntlPlugin from 'next-intl/plugin'

const withNextIntl = createNextIntlPlugin('./i18n/request.ts')

const nextConfig: NextConfig = {
  images: {
    remotePatterns: [
      {
        protocol: 'https',
        hostname: 'images.unsplash.com',
      },
    ],
  },
  // The sworn translations service moved to its own site. `:path*` also
  // matches the bare page, so each rule covers the page and every subpath.
  async redirects() {
    return [
      { source: '/sworn-translations/:path*', destination: 'https://translategoed.com/en', permanent: true },
      { source: '/en/sworn-translations/:path*', destination: 'https://translategoed.com/en', permanent: true },
      { source: '/nl/sworn-translations/:path*', destination: 'https://translategoed.com/', permanent: true },
      { source: '/fr/sworn-translations/:path*', destination: 'https://translategoed.com/fr', permanent: true },
      { source: '/es/sworn-translations/:path*', destination: 'https://translategoed.com/es', permanent: true },
    ]
  },
  async headers() {
    return [
      {
        // Flags never change; if one ever does, give the file a new name
        source: '/flags/:file*',
        headers: [{ key: 'Cache-Control', value: 'public, max-age=31536000, immutable' }],
      },
    ]
  },
}

export default withNextIntl(nextConfig)
