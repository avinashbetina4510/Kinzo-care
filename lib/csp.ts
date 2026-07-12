// Per-request Content-Security-Policy, nonce-based per Next.js's documented
// pattern (https://nextjs.org/docs/app/building-your-application/configuring/content-security-policy).
// 'strict-dynamic' lets Next's own nonce'd scripts load their chunks without
// naming every hash; browsers that don't support it fall back to 'self'.
export function buildCsp(nonce: string): string {
  return `
    default-src 'self';
    script-src 'self' 'nonce-${nonce}' 'strict-dynamic';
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
