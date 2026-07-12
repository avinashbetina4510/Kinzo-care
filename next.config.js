/** @type {import('next').NextConfig} */
const nextConfig = {
  images: {
    formats: ["image/avif", "image/webp"],
    deviceSizes: [640, 750, 828, 1080, 1200, 1920],
    minimumCacheTTL: 86400,
  },

  async headers() {
    return [
      {
        source: "/(.*)",
        headers: [
          { key: "X-Content-Type-Options",    value: "nosniff" },
          { key: "X-Frame-Options",            value: "SAMEORIGIN" },
          { key: "X-XSS-Protection",           value: "1; mode=block" },
          { key: "Referrer-Policy",            value: "strict-origin-when-cross-origin" },
          // geolocation=(self) — connector live tracking on /track needs browser GPS
          { key: "Permissions-Policy",         value: "camera=(), microphone=(), geolocation=(self)" },
          // 2 years, includeSubDomains, preload-eligible. Harmless over plain HTTP in dev — browsers
          // only honor HSTS on responses actually served over HTTPS.
          { key: "Strict-Transport-Security",  value: "max-age=63072000; includeSubDomains; preload" },
          // Content-Security-Policy is set per-request in middleware.ts (nonce-based for script-src).
        ],
      },
      {
        source: "/admin(.*)",
        headers: [
          { key: "X-Robots-Tag", value: "noindex, nofollow" },
          { key: "Cache-Control", value: "no-store" },
        ],
      },
      {
        source: "/api/(.*)",
        headers: [
          { key: "Cache-Control", value: "no-store" },
        ],
      },
    ];
  },

  async redirects() {
    return [
      { source: "/home",         destination: "/",            permanent: true },
      { source: "/about",        destination: "/#about",      permanent: false },
      { source: "/contact",      destination: "/#contact",    permanent: false },
      { source: "/faq",          destination: "/#contact",    permanent: false },
      { source: "/how-it-works", destination: "/#how-it-works", permanent: false },
    ];
  },

  experimental: {
    // Starts the live-location watchdog once per server (lib/watchdog.ts)
    instrumentationHook: true,
  },

  output: "standalone",
  poweredByHeader: false,
  compress: true,
};

module.exports = nextConfig;
