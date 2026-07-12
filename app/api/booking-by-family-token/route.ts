import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { log } from "@/lib/logger";

export const dynamic = "force-dynamic";

const LINK_WINDOW_MS = 48 * 60 * 60 * 1000; // family link stays live 48h after completion

// GET /api/booking-by-family-token?token=abc123
// Limited booking info for family tracking. Expires 48h after completion (410).
export async function GET(req: NextRequest) {
  try {
    const token = req.nextUrl.searchParams.get("token");
    if (!token || token.length < 16) return NextResponse.json({ error: "token required" }, { status: 400 });

    const booking = await prisma.booking.findUnique({
      where: { familyToken: token },
      include: {
        connector:   { select: { name: true } },
        checkpoints: { orderBy: { createdAt: "asc" } },
        feedback:    { where: { byRole: "FAMILY" }, select: { id: true } },
        locationPings: { orderBy: { createdAt: "desc" }, take: 1 },
      },
    });
    if (!booking) return NextResponse.json({ error: "Invalid link" }, { status: 404 });

    // Expiry: 48h after completion
    if (
      booking.status === "COMPLETED" &&
      booking.completedAt &&
      Date.now() - booking.completedAt.getTime() > LINK_WINDOW_MS
    ) {
      return NextResponse.json({ error: "This link has expired" }, { status: 410 });
    }

    return NextResponse.json({
      ref:               booking.ref,
      patientName:       booking.patientName,
      hospital:          booking.hospital,
      date:              booking.date,
      time:              booking.time,
      status:            booking.status,
      completedAt:       booking.completedAt,
      connectorName:     booking.connector?.name ?? null,
      checkpoints:       booking.checkpoints,
      latestPing:        booking.locationPings[0] ?? null,
      feedbackSubmitted: booking.feedback.length > 0,
    });
  } catch (e) {
    log.error("family-token", "lookup failed", e);
    return NextResponse.json({ error: "Failed" }, { status: 500 });
  }
}
