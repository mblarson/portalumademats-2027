export default {
  images: {
    remotePatterns: [new URL('https://qvsjlvdiuxuotlmdmtzr.supabase.co/storage/v1/object/public/lider_covers/cover-*')],
    minimumCacheTTL: 604800,
  },
  env: { PORTAL_PUBLIC_HOST: process.env.VERCEL_PROJECT_PRODUCTION_URL || 'www.umademats.com.br' },
  experimental: { cpus: 2 },
  devIndicators: false,
  async headers() {
    return [{ source: '/jornadabiblica/sw.js', headers: [
      { key: 'Service-Worker-Allowed', value: '/jornadabiblica' },
      { key: 'Cache-Control', value: 'no-cache' }
    ] }]
  },
  async rewrites() {
    return [
      { source: '/games', destination: '/games/index.html' },
      { source: '/jornadabiblica', destination: '/jornadabiblica/index.html' }
    ]
  }
}
