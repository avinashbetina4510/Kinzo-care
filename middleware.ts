import { NextRequest, NextResponse } from "next/server";
import { requireSecret } from "@/lib/env";
import { buildCsp } from "@/lib/csp";

// Two independent jobs share this one middleware (Next.js only runs one
// middleware per request, so both live here rather than as separate files):
//
// 1. Default-deny gate for /api/*.
//    Every API route requires a valid admin session unless it is explicitly
//    listed here as public. Public routes carry their own credential
//    (connector token, family token, or OTP) and their own rate limits.
//    Routes ALSO call requireAdmin() internally — this middleware is
//    defense in depth, not the only lock.
//
// 2. Content-Security-Policy header for every request (pages and APIs).
//    Applied here rather than next.config.js's static headers() because
//    middleware runs on every request uniformly for both static and
//    dynamic routes. (See lib/csp.ts for why this isn't nonce-based.)

const PUBLIC_ROUTES: { pattern: RegExp; methods: string[] }[] = [
  { pattern: /^\/api\/health$/,                   methods: ["GET"] },                   // uptime monitor / hosting provider health check
  { pattern: /^\/api\/auth\//,                    methods: ["GET", "POST"] },           // NextAuth (Google sign-in)
  { pattern: /^\/api\/me\//,                      methods: ["GET", "POST", "PUT"] },    // customer self-service (session-checked inside)
  { pattern: /^\/api\/admin\/session$/,           methods: ["GET", "POST", "DELETE"] }, // login/logout/check
  { pattern: /^\/api\/public\/bookings$/,         methods: ["POST"] },                  // website booking form
  { pattern: /^\/api\/contact$/,                  methods: ["POST"] },                  // contact form
  { pattern: /^\/api\/verify-otp$/,               methods: ["POST"] },                  // connector token + OTP
  { pattern: /^\/api\/tracking$/,                 methods: ["POST"] },                  // connector token
  { pattern: /^\/api\/checkpoints$/,              methods: ["POST"] },                  // connector token
  { pattern: /^\/api\/incidents$/,                methods: ["POST"] },                  // connector/family token (or admin)
  { pattern: /^\/api\/feedback$/,                 methods: ["POST"] },                  // family token
  { pattern: /^\/api\/booking-by-token$/,         methods: ["GET"] },                   // connector token
  { pattern: /^\/api\/booking-by-family-token$/,  methods: ["GET"] },                   // family token
];

// Fails closed in production if SESSION_SECRET is unset (see lib/env.ts).
// Read lazily inside hmacKey(), not as a top-level const — see the matching
// comment in lib/auth.ts for why: `next build` statically imports route
// modules (and bundles middleware) at build time, before any request
// exists to actually need this value.
const encoder = new TextEncoder();
let cachedKey: CryptoKey | null = null;

async function hmacKey(): Promise<CryptoKey> {
  if (!cachedKey) {
    const secret = requireSecret("SESSION_SECRET", "dev-session-secret-CHANGE-IN-PRODUCTION");
    cachedKey = await crypto.subtle.importKey(
      "raw", encoder.encode(secret), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]
    );
  }
  return cachedKey;
}

// Verifies "<expiry_ms>.<hmac_sha256_hex>" using Web Crypto (Edge runtime safe).
async function verifySession(token: string | undefined): Promise<boolean> {
  if (!token) return false;
  const dot = token.lastIndexOf(".");
  if (dot < 1) return false;
  const data = token.slice(0, dot);
  const mac = token.slice(dot + 1);

  const sig = await crypto.subtle.sign("HMAC", await hmacKey(), encoder.encode(data));
  const expected = Array.from(new Uint8Array(sig)).map((b) => b.toString(16).padStart(2, "0")).join("");

  if (expected.length !== mac.length) return false;
  let diff = 0;
  for (let i = 0; i < expected.length; i++) diff |= expected.charCodeAt(i) ^ mac.charCodeAt(i);
  if (diff !== 0) return false;

  const expiry = parseInt(data, 10);
  return Number.isFinite(expiry) && Date.now() < expiry;
}

export async function middleware(req: NextRequest) {
  const { pathname } = req.nextUrl;
  const csp = buildCsp();

  if (pathname.startsWith("/api/")) {
    const isPublic = PUBLIC_ROUTES.some(
      (r) => r.pattern.test(pathname) && r.methods.includes(req.method)
    );
    if (!isPublic) {
      const ok = await verifySession(req.cookies.get("kz_session")?.value);
      if (!ok) {
        return NextResponse.json(
          { error: "Unauthorized" },
          { status: 401, headers: { "Content-Security-Policy": csp } }
        );
      }
    }
  }

  const response = NextResponse.next();
  response.headers.set("Content-Security-Policy", csp);
  return response;
}

export const config = {
  // Runs on every request except static assets/images — CSP applies
  // site-wide; the /api/* admin gate above only fires for API paths.
  matcher: ["/((?!_next/static|_next/image|favicon.ico).*)"],
};
