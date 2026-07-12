import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { requireAdmin } from "@/lib/auth";
import { sendVisitComplete } from "@/lib/whatsapp";
import { log } from "@/lib/logger";

// Ride actions require live location: a ping within the last 5 minutes.
const LOCATION_FRESHNESS_MS = 5 * 60 * 1000;

export const dynamic = "force-dynamic";

const VALID_TYPES = [
  "PICKED_UP", "EN_ROUTE_HOSPITAL", "ARRIVED_HOSPITAL",
  "VISIT_STARTED", "VISIT_ENDED", "HEADING_HOME", "PATIENT_HOME",
];

// GET /api/checkpoints?ref=KZ-XXX → all checkpoints (admin only)
export async function GET(req: NextRequest) {
  const denied = requireAdmin(req);
  if (denied) return denied;

  try {
    const ref = req.nextUrl.searchParams.get("ref");
    if (!ref) return NextResponse.json({ error: "ref required" }, { status: 400 });

    const booking = await prisma.booking.findUnique({ where: { ref } });
    if (!booking) return NextResponse.json({ error: "Not found" }, { status: 404 });

    const checkpoints = await prisma.checkpoint.findMany({
      where:   { bookingId: booking.id },
      orderBy: { createdAt: "asc" },
    });
    return NextResponse.json(checkpoints);
  } catch (e) {
    log.error("checkpoints", "list failed", e);
    return NextResponse.json({ error: "Failed" }, { status: 500 });
  }
}

// POST /api/checkpoints   body: { token, type, notes?, lat?, lng? }
// Auth: connectorToken
export async function POST(req: NextRequest) {
  try {
    const { token, type, notes, lat, lng } = await req.json();
    if (!token || !type) return NextResponse.json({ error: "token and type required" }, { status: 400 });
    if (!VALID_TYPES.includes(type)) {
      return NextResponse.json({ error: "Invalid checkpoint type" }, { status: 400 });
    }

    const booking = await prisma.booking.findUnique({
      where:   { connectorToken: token },
      include: { connector: { select: { name: true } } },
    });
    if (!booking) return NextResponse.json({ error: "Invalid token" }, { status: 401 });
    if (booking.status !== "IN_PROGRESS") {
      return NextResponse.json({ error: "Booking not in progress" }, { status: 400 });
    }

    // Enforce live location: the ride can only progress while GPS is streaming.
    const freshPing = await prisma.locationPing.findFirst({
      where:  { bookingId: booking.id, createdAt: { gte: new Date(Date.now() - LOCATION_FRESHNESS_MS) } },
      select: { id: true },
    });
    if (!freshPing) {
      return NextResponse.json(
        { error: "Live location is required. Enable GPS to continue the ride.", code: "LOCATION_REQUIRED" },
        { status: 428 }
      );
    }

    // Deduplication: each checkpoint type can only be logged once per booking
    const existing = await prisma.checkpoint.findFirst({
      where: { bookingId: booking.id, type },
    });
    if (existing) {
      return NextResponse.json({ error: "Checkpoint already logged", checkpoint: existing }, { status: 409 });
    }

    const checkpoint = await prisma.checkpoint.create({
      data: {
        bookingId: booking.id,
        type,
        notes: notes ?? null,
        lat:   lat != null ? Number(lat) : null,
        lng:   lng != null ? Number(lng) : null,
      },
    });

    await prisma.activity.create({
      data: {
        action:   "CHECKPOINT",
        entity:   "Booking",
        entityId: booking.id,
        details:  `${booking.ref} checkpoint: ${type}`,
      },
    });

    // PATIENT_HOME → complete the booking + revoke connector token
    if (type === "PATIENT_HOME") {
      await prisma.booking.update({
        where: { id: booking.id },
        data:  {
          status:         "COMPLETED",
          connectorToken: null,        // revoke — connector link is dead after completion
          completedAt:    new Date(),  // family link expires 48h from now
        },
      });
      await prisma.activity.create({
        data: {
          action:   "BOOKING_COMPLETED",
          entity:   "Booking",
          entityId: booking.id,
          details:  `${booking.ref} completed via PATIENT_HOME checkpoint`,
        },
      });
      // Invite feedback: message patient and family with the family-link URL.
      // The family page shows the rating form as soon as the visit is complete.
      sendVisitComplete(booking.patientPhone, booking.patientName, booking.familyToken ?? undefined)
        .catch((e) => log.error("whatsapp", "visit complete to patient failed", e, { ref: booking.ref }));
      if (booking.familyPhone) {
        sendVisitComplete(booking.familyPhone, booking.patientName, booking.familyToken ?? undefined)
          .catch((e) => log.error("whatsapp", "visit complete to family failed", e, { ref: booking.ref }));
      }
    }

    return NextResponse.json({ success: true, checkpoint });
  } catch (e) {
    log.error("checkpoints", "create failed", e);
    return NextResponse.json({ error: "Failed" }, { status: 500 });
  }
}
