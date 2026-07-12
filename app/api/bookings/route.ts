import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { requireAdmin } from "@/lib/auth";
import { parseBody, adminBookingCreateSchema } from "@/lib/validation";
import { generateBookingRef, isUniqueViolation } from "@/lib/booking-ref";
import { resolveDateRange } from "@/lib/dates";
import { log } from "@/lib/logger";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  const denied = requireAdmin(req);
  if (denied) return denied;

  try {
    const sp     = req.nextUrl.searchParams;
    const status = sp.get("status");
    const search = sp.get("q");
    const { from, to } = resolveDateRange(sp);

    const where: Record<string, unknown> = {};
    if (status) where.status = status;
    if (from || to) {
      where.date = {};
      if (from) (where.date as Record<string, unknown>).gte = from;
      if (to)   (where.date as Record<string, unknown>).lte = to;
    }
    if (search) {
      // mode: "insensitive" — Postgres contains is case-sensitive by default
      where.OR = [
        { patientName:  { contains: search, mode: "insensitive" } },
        { hospital:     { contains: search, mode: "insensitive" } },
        { ref:          { contains: search, mode: "insensitive" } },
        { patientPhone: { contains: search, mode: "insensitive" } },
      ];
    }

    const bookings = await prisma.booking.findMany({
      where,
      include: { connector: { select: { id: true, name: true, phone: true } } },
      orderBy: { date: "desc" },
      take: 500,
    });
    return NextResponse.json(bookings);
  } catch (e) {
    log.error("bookings", "list failed", e);
    return NextResponse.json({ error: "Failed to fetch bookings" }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  const denied = requireAdmin(req);
  if (denied) return denied;

  const { data, response } = await parseBody(req, adminBookingCreateSchema);
  if (response) return response;

  try {
    // Retry on the (rare) ref collision between concurrent creates
    for (let attempt = 0; attempt < 3; attempt++) {
      const ref = await generateBookingRef();
      try {
        const booking = await prisma.booking.create({
          data: {
            ref,
            patientName:  data.patientName,
            patientPhone: data.patientPhone,
            hospital:     data.hospital,
            location:     data.location    || null,
            date:         new Date(data.date),
            time:         data.time,
            connectorId:  data.connectorId || null,
            notes:        data.notes       || null,
            source:       data.source      || "admin",
            familyPhone:  data.familyPhone || null,
          },
          include: { connector: { select: { id: true, name: true } } },
        });

        await prisma.activity.create({
          data: {
            action:   "BOOKING_CREATED",
            entity:   "Booking",
            entityId: booking.id,
            details:  `Booking ${ref} created for ${data.patientName} at ${data.hospital}`,
          },
        });

        return NextResponse.json(booking, { status: 201 });
      } catch (e) {
        if (isUniqueViolation(e) && attempt < 2) continue;
        throw e;
      }
    }
    return NextResponse.json({ error: "Failed to create booking" }, { status: 500 });
  } catch (e) {
    log.error("bookings", "create failed", e);
    return NextResponse.json({ error: "Failed to create booking" }, { status: 500 });
  }
}
