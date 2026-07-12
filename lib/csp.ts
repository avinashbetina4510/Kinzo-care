// Content-Security-Policy.
//
// Earlier version used a per-request random nonce + 'strict-dynamic', per
// Next.js's documented pattern. That works for fully dynamic rendering, but
// this app mixes static and dynamic routes: statically prerendered pages
// (the marketing homepage, /privacy, /terms, etc.) render their HTML once
// at build time, while middleware generates a *new* random nonce on every
// request for the CSP header. Those two nonces never match on a static
// route, so every single script on the page — Next's own runtime chunks
// included — got silently blocked. Confirmed via Playwright against an
// actual production build: every /_next/static/chunks/*.js load and every
// inline hydration script was rejected.
//
// 'self' works for all of Next's own script tags without needing a nonce
// at all, since they're same-origin. 'unsafe-inline' is still required for
// Next's inline hydration/RSC-payload scripts (no way around that without
// reintroducing the nonce-matching problem) — the real protection here is
// omitting 'unsafe-eval', which blocks the most commonly exploited
// injection vector (eval/Function-based payloads), and restricting
// script-src to same-origin so an attacker can't load an external script.
//
// 'unsafe-eval' is allowed ONLY outside production: Next.js's dev server
// (Fast Refresh, its webpack dev runtime) evaluates code via eval(), and
// blocking it doesn't just print a console warning — it was silently
// breaking button click handlers in dev mode (confirmed: the admin login
// button's onClick never even reached its fetch() call). Production builds
// don't use eval-based dev tooling, so the stricter policy applies there.
export function buildCsp(): string {
  const scriptSrc = process.env.NODE_ENV === "production"
    ? "'self' 'unsafe-inline'"
    : "'self' 'unsafe-inline' 'unsafe-eval'";

  return `
    default-src 'self';
    script-src ${scriptSrc};
    style-src 'self' 'unsafe-inline';
    img-src 'self' blob: data:;
    font-src 'self' data:;
    connect-src 'self';
    object-src 'none';
    base-uri 'self';
    form-action 'self';
    frame-ancestors 'self';
    upgrade-insecure-requests;
  `
    .replace(/\s{2,}/g, " ")
    .trim();
}
