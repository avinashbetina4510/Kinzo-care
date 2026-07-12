import { NextRequest, NextResponse } from "next/server";

// Default-deny gate for /api/*.
// Every API route requires a valid admin session unless it is explicitly
// listed here as public. Public routes carry their own credential
// (connector token, family token, or OTP) and their own rate limits.
//
// Routes ALSO call requireAdmin() internally — this middleware is
// defense in depth, not the only lock.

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

const SECRET = process.env.SESSION_SECRET ?? "dev-session-secret-CHANGE-IN-PRODUCTION";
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

  const isPublic = PUBLIC_ROUTES.some(
    (r) => r.pattern.test(pathname) && r.methods.includes(req.method)
  );
  if (isPublic) return NextResponse.next();

  const ok = await verifySession(req.cookies.get("kz_session")?.value);
  if (ok) return NextResponse.next();

  return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
}

export const config = {
  matcher: ["/api/:path*"],
};
