export default {
  experimental: { cpus: 2 },
  devIndicators: false,
  async rewrites() {
    return [{ source: '/games', destination: '/games/index.html' }]
  }
}
