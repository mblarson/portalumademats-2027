export default {
  env: { PORTAL_PUBLIC_HOST: process.env.VERCEL_PROJECT_PRODUCTION_URL || 'www.umademats.com.br' },
  experimental: { cpus: 2 },
  devIndicators: false,
  async rewrites() {
    return [{ source: '/games', destination: '/games/index.html' }]
  }
}
