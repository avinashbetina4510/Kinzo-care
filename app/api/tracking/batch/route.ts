import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { requireAdmin } from "@/lib/auth";
import { log } from "@/lib/logger";

export const dynamic = "force-dynamic";

const MAX_REFS = 200;

// GET /api/tracking/batch?refs=KZ-1,KZ-2,...  → { [ref]: { ping, checkpoints } }
// Admin only. Replaces the previous pattern of calling /api/tracking?ref= and
// /api/checkpoints?ref= once per active visit (2N+1 requests for N visits) —
// this does it in 3 queries total regardless of N.
export async function GET(req: NextRequest) {
  const denied = requireAdmin(req);
  if (denied) return denied;

  try {
    const raw = req.nextUrl.searchParams.get("refs") ?? "";
    const refs = Array.from(new Set(raw.split(",").map((r) => r.trim()).filter(Boolean))).slice(0, MAX_REFS);
    if (refs.length === 0) return NextResponse.json({ error: "refs required" }, { status: 400 });

    const bookings = await prisma.booking.findMany({
      where:  { ref: { in: refs } },
      select: { id: true, ref: true },
    });
    const bookingIds = bookings.map((b) => b.id);
    const refByBookingId = new Map(bookings.map((b) => [b.id, b.ref]));

    const [pings, checkpoints] = await Promise.all([
      prisma.locationPing.findMany({
        where:   { bookingId: { in: bookingIds } },
        orderBy: { createdAt: "desc" },
      }),
      prisma.checkpoint.findMany({
        where:   { bookingId: { in: bookingIds } },
        orderBy: { createdAt: "asc" },
      }),
    ]);

    const latestPingByRef: Record<string, typeof pings[number] | null> = {};
    for (const ping of pings) {
      const ref = refByBookingId.get(ping.bookingId);
      if (ref && !(ref in latestPingByRef)) latestPingByRef[ref] = ping; // first hit per booking = latest (desc order)
    }

    const checkpointsByRef: Record<string, typeof checkpoints> = {};
    for (const cp of checkpoints) {
      const ref = refByBookingId.get(cp.bookingId);
      if (!ref) continue;
      (checkpointsByRef[ref] ??= []).push(cp);
    }

    const result: Record<string, { ping: typeof pings[number] | null; checkpoints: typeof checkpoints }> = {};
    for (const ref of refs) {
      result[ref] = { ping: latestPingByRef[ref] ?? null, checkpoints: checkpointsByRef[ref] ?? [] };
    }

    return NextResponse.json(result);
  } catch (e) {
    log.error("tracking", "batch fetch failed", e);
    return NextResponse.json({ error: "Failed" }, { status: 500 });
  }
}
