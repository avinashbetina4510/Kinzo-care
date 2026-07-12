import { NextRequest, NextResponse } from "next/server";
import { checkAdminPassword, createAdminSession, requireAdmin } from "@/lib/auth";
import { rateLimit, clientIp } from "@/lib/rate-limit";
import { prisma } from "@/lib/db";
import { log } from "@/lib/logger";

// Fire-and-forget audit entry — never blocks or fails the response on a
// logging error (a slow/failed Activity write must not affect login UX).
function logAuthEvent(action: string, ip: string) {
  prisma.activity
    .create({ data: { action, entity: "Admin", details: `IP ${ip}` } })
    .catch((e) => log.error("admin-session", "failed to log auth event", e, { action }));
}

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
  const ip = clientIp(req);
  // 5 attempts per 15 minutes per IP — blocks password brute force
  const limited = rateLimit(`login:${ip}`, 5, 15 * 60 * 1000);
  if (limited) return limited;

  const { password } = await req.json().catch(() => ({ password: "" }));
  if (!checkAdminPassword(password ?? "")) {
    logAuthEvent("ADMIN_LOGIN_FAILED", ip);
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  logAuthEvent("ADMIN_LOGIN_SUCCESS", ip);
  const res = NextResponse.json({ ok: true });
  res.cookies.set("kz_session", createAdminSession(), COOKIE_OPTS);
  return res;
}

// DELETE → clear session cookie
export async function DELETE(req: NextRequest) {
  logAuthEvent("ADMIN_LOGOUT", clientIp(req));
  const res = NextResponse.json({ ok: true });
  res.cookies.delete("kz_session");
  return res;
}
