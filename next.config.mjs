/** @type {import('next').NextConfig} */
const nextConfig = {
  experimental: {
    optimizePackageImports: ['lucide-react'],
  },
  images: {
    remotePatterns: [
      {
        protocol: 'https',
        hostname: 'images.unsplash.com',
      },
      {
        protocol: 'https',
        hostname: '*.public.blob.vercel-storage.com',
      },
      {
        protocol: 'https',
        hostname: 'u1kwkwq0sju0a3pp.public.blob.vercel-storage.com',
      },
      {
        protocol: 'https',
        hostname: 'lh3.googleusercontent.com',
      },
    ],
  },
  async headers() {
    return [
      {
        source: '/(.*)',
        headers: [
          { key: 'X-Content-Type-Options', value: 'nosniff' },
          { key: 'X-Frame-Options', value: 'DENY' },
          { key: 'X-XSS-Protection', value: '1; mode=block' },
          { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
          { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=(self)' },
        ],
      },
      {
        // App links: lets vchuki.com product/blog links open in the VCHUKI app
        source: '/.well-known/apple-app-site-association',
        headers: [{ key: 'Content-Type', value: 'application/json' }],
      },
      {
        source: '/product/:slug',
        headers: [
          { key: 'X-Robots-Tag', value: 'index, follow, noarchive' },
          { key: 'Link', value: '</product/:slug>; rel="canonical"' },
        ],
      },
    ];
  },
  async redirects() {
    return [
      // SEO: Redirect old/common misspellings to brand
      { source: '/vchuki', destination: '/', permanent: true },
      { source: '/home', destination: '/', permanent: true },
      // HIGH-INTENT KEYWORD LANDING PAGES (redirect to category)
      { source: '/full-sleeve-shirts', destination: '/shop/linen-full-sleeve', permanent: false },
      { source: '/half-sleeve-shirts', destination: '/shop/linen-half-sleeve', permanent: false },
      { source: '/short-kurtas', destination: '/shop/kurta-half-sleeve', permanent: false },
      { source: '/short-kurta-for-men', destination: '/shop/kurta-half-sleeve', permanent: false },
      { source: '/linen-shirts-men', destination: '/shop/linen-full-sleeve', permanent: false },
      { source: '/linen-shirts-for-men', destination: '/shop/linen-full-sleeve', permanent: false },
      { source: '/cotton-linen-shirts', destination: '/shop', permanent: false },
      { source: '/premium-shirts-for-men', destination: '/shop', permanent: false },
      { source: '/summer-shirts-men', destination: '/shop/linen-half-sleeve', permanent: false },
      { source: '/kurta-for-men', destination: '/shop/kurta-half-sleeve', permanent: false },
      { source: '/premium-kurta-men', destination: '/shop/kurta-full-sleeve', permanent: false },
      { source: '/luxury-ethnic-wear-men', destination: '/shop/kurta-full-sleeve', permanent: false },
      // Catalogue moved from /shirts to /shop when winterwear launched (Nov 2026)
      { source: '/shirts', destination: '/shop', permanent: true },
      { source: '/shirts/', destination: '/shop', permanent: true },
      { source: '/shirts/linen', destination: '/shop/shirts', permanent: true },
      { source: '/shirts/:category', destination: '/shop/:category', permanent: true },
      // Winterwear keyword landing pages
      { source: '/hoodies', destination: '/shop/hoodies', permanent: false },
      { source: '/hoodies-for-men', destination: '/shop/hoodies', permanent: false },
      { source: '/sweatshirts', destination: '/shop/sweatshirts', permanent: false },
      { source: '/sweatshirts-for-men', destination: '/shop/sweatshirts', permanent: false },
      { source: '/joggers', destination: '/shop/joggers', permanent: false },
      { source: '/joggers-for-men', destination: '/shop/joggers', permanent: false },
      { source: '/winterwear', destination: '/shop/winterwear', permanent: false },
      { source: '/winter-wear-men', destination: '/shop/winterwear', permanent: false },
      // Category aliases
      { source: '/linen-shirts', destination: '/shop/linen-full-sleeve', permanent: true },
      { source: '/kurta', destination: '/shop/kurtas', permanent: true },
      { source: '/kurtas', destination: '/shop/kurtas', permanent: true },
      { source: '/linen', destination: '/shop/shirts', permanent: true },
      { source: '/formal-shirts', destination: '/shop', permanent: true },
      { source: '/casual-shirts', destination: '/shop', permanent: true },
      { source: '/premium-shirts', destination: '/shop', permanent: true },
      // Trailing slash normalization
      { source: '/blog/', destination: '/blog', permanent: true },
      { source: '/about/', destination: '/about', permanent: true },
      // Old indexed products that no longer exist — redirect to collection
      { source: '/product/heritage-urban-oversized-shirt-navy-332', destination: '/shop', permanent: true },
      { source: '/product/classic-sherwani-style-shirt-olive-495', destination: '/shop', permanent: true },
      { source: '/product/classic-dobby-texture-shirt-white-41', destination: '/shop', permanent: true },
    ];
  },
};

export default nextConfig;
