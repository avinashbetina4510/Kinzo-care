import { NextRequest, NextResponse } from "next/server";
import { checkAdminPassword, createAdminSession, requireAdmin } from "@/lib/auth";
import { rateLimit, clientIp } from "@/lib/rate-limit";

const COOKIE_OPTS = {
  httpOnly:  true,
  sameSite:  "strict" as const,
  path:      "/",
  maxAge:    86400, // 24h
  secure:    process.env.NODE_ENV === "production",
};

// GET  → check if current session is valid (used by admin page on mount)
export async function GET(req: NextRequest) {
  const denied = requireAdmin(req);
  if (denied) return denied;
  return NextResponse.json({ ok: true });
}

// POST { password } → create session, set HttpOnly cookie
export async function POST(req: NextRequest) {
  // 5 attempts per 15 minutes per IP — blocks password brute force
  const limited = rateLimit(`login:${clientIp(req)}`, 5, 15 * 60 * 1000);
  if (limited) return limited;

  const { password } = await req.json().catch(() => ({ password: "" }));
  if (!checkAdminPassword(password ?? "")) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const res = NextResponse.json({ ok: true });
  res.cookies.set("kz_session", createAdminSession(), COOKIE_OPTS);
  return res;
}

// DELETE → clear session cookie
export async function DELETE(_req: NextRequest) {
  const res = NextResponse.json({ ok: true });
  res.cookies.delete("kz_session");
  return res;
}
