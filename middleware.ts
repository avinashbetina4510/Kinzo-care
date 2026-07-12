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
// 2. Nonce-based CSP for every request (pages and APIs), per Next.js's
//    documented pattern. The nonce is forwarded as a request header so
//    Server Components can read it, and Next automatically applies it to
//    its own inline/hydration scripts because it reads the nonce back out
//    of the CSP response header.

const PUBLIC_ROUTES: { pattern: RegExp; methods: string[] }[] = [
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
const SECRET = requireSecret("SESSION_SECRET", "dev-session-secret-CHANGE-IN-PRODUCTION");
const encoder = new TextEncoder();
let cachedKey: CryptoKey | null = null;

async function hmacKey(): Promise<CryptoKey> {
  if (!cachedKey) {
    cachedKey = await crypto.subtle.importKey(
      "raw", encoder.encode(SECRET), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]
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
  const nonce = crypto.randomUUID();
  const csp = buildCsp(nonce);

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

  const requestHeaders = new Headers(req.headers);
  requestHeaders.set("x-nonce", nonce);
  const response = NextResponse.next({ request: { headers: requestHeaders } });
  response.headers.set("Content-Security-Policy", csp);
  return response;
}

export const config = {
  // Runs on every request except static assets/images — CSP applies
  // site-wide; the /api/* admin gate above only fires for API paths.
  matcher: ["/((?!_next/static|_next/image|favicon.ico).*)"],
};
