import { createHmac, timingSafeEqual } from "crypto";
import { NextRequest, NextResponse } from "next/server";
import { requireSecret } from "@/lib/env";

// Session token: "<expiry_ms>.<hmac_sha256(expiry_ms, SESSION_SECRET)>"
// Stateless — no DB, no in-memory store. Valid across restarts as long as secret is constant.
// Fails closed in production: refuses to serve a request rather than silently
// accept a well-known default password/secret (both were previously
// hardcoded fallbacks).
//
// Read lazily (on first actual use), not as a top-level const: `next build`
// statically imports every route module to collect page data, which would
// otherwise run this check — and throw — during the Docker image build
// itself, long before any real request or a chance to set env vars.
// Confirmed by actually running `docker build` on the unmodified Dockerfile.
let _secret: string | undefined;
function getSecret(): string {
  return (_secret ??= requireSecret("SESSION_SECRET", "dev-session-secret-CHANGE-IN-PRODUCTION"));
}
let _password: string | undefined;
function getPassword(): string {
  return (_password ??= requireSecret("ADMIN_PASSWORD", "kinzocare2026"));
}

const SESSION_MAX_MS = 24 * 60 * 60 * 1000; // 24h

export function createAdminSession(): string {
  const expiry = String(Date.now() + SESSION_MAX_MS);
  const mac    = createHmac("sha256", getSecret()).update(expiry).digest("hex");
  return `${expiry}.${mac}`;
}

export function verifyAdminSession(token: string | undefined): boolean {
  if (!token) return false;
  const dot = token.lastIndexOf(".");
  if (dot < 1) return false;
  const data = token.slice(0, dot);
  const mac  = token.slice(dot + 1);
  const expected = createHmac("sha256", getSecret()).update(data).digest("hex");
  try {
    if (!timingSafeEqual(Buffer.from(mac), Buffer.from(expected))) return false;
  } catch {
    return false; // mismatched lengths
  }
  return Date.now() < parseInt(data, 10);
}

export function checkAdminPassword(input: string): boolean {
  // Constant-time compare to prevent timing attacks
  const trimmed = input?.trim() ?? "";
  if (!trimmed) return false;
  const password = getPassword();
  // Pad both to same length so timingSafeEqual doesn't throw on mismatch
  const a = Buffer.from(trimmed.padEnd(password.length, "\0"));
  const b = Buffer.from(password.padEnd(trimmed.length, "\0"));
  return timingSafeEqual(a, b) && trimmed.length === password.length;
}

// Call at the top of any protected API route. Returns a 401 response or null (OK).
export function requireAdmin(req: NextRequest): NextResponse | null {
  const token = req.cookies.get("kz_session")?.value;
  if (verifyAdminSession(token)) return null;
  return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
}
