import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/nextauth";
import { prisma } from "@/lib/db";
import { log } from "@/lib/logger";

export const dynamic = "force-dynamic";

// GET /api/me/bookings — the signed-in customer's own bookings.
// DPDP note: returns only bookings created while signed in (linked by userId).
// Guest bookings with the same phone are not exposed without phone verification.
export async function GET() {
  try {
    const session = await getServerSession(authOptions);
    const userId = (session?.user as { id?: string } | undefined)?.id;
    if (!userId) return NextResponse.json({ error: "Sign in required" }, { status: 401 });

    const bookings = await prisma.booking.findMany({
      where:   { userId },
      orderBy: { date: "desc" },
      take:    100,
      select: {
        id: true, ref: true, patientName: true, hospital: true, location: true,
        date: true, time: true, status: true, createdAt: true, completedAt: true,
        connector: { select: { name: true } },
        feedback:  { where: { byRole: "FAMILY" }, select: { rating: true } },
      },
    });
    return NextResponse.json(bookings);
  } catch (e) {
    log.error("me", "bookings failed", e);
    return NextResponse.json({ error: "Failed" }, { status: 500 });
  }
}
