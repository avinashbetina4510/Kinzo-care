import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";

export const dynamic = "force-dynamic";

// GET /api/health — public, unauthenticated. For uptime monitors and the
// hosting provider's own health check (Render/Railway ping this before
// routing traffic to a new deploy). Confirms the app can actually reach
// Postgres, not just that the Node process is alive.
export async function GET() {
  try {
    await prisma.$queryRaw`SELECT 1`;
    return NextResponse.json({ status: "ok" });
  } catch {
    return NextResponse.json({ status: "error", detail: "database unreachable" }, { status: 503 });
  }
}
