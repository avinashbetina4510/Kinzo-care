import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";

export const dynamic = "force-dynamic";

// GET /api/booking-by-token?token=abc123
// Returns booking for the connector — strips all PII except what they need.
// Also returns existing checkpoints so the page can restore state on reload.
export async function GET(req: NextRequest) {
  try {
    const token = req.nextUrl.searchParams.get("token");
    if (!token) return NextResponse.json({ error: "token required" }, { status: 400 });

    const booking = await prisma.booking.findUnique({
      where:   { connectorToken: token },
      include: {
        connector:   { select: { id: true, name: true } },
        checkpoints: { orderBy: { createdAt: "asc" } },
      },
    });
    if (!booking) return NextResponse.json({ error: "Invalid token" }, { status: 404 });

    // Strip sensitive fields — connector sees operational info only, never patient phone
    const { patientPhone, familyPhone, otp, otpAttempts, otpLockedAt, connectorToken, familyToken, ...safe } = booking;
    return NextResponse.json(safe);
  } catch {
    return NextResponse.json({ error: "Failed" }, { status: 500 });
  }
}
