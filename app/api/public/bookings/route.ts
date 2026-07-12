import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { parseBody, publicBookingSchema } from "@/lib/validation";
import { rateLimit, clientIp } from "@/lib/rate-limit";
import { log } from "@/lib/logger";
import { generateBookingRef, isUniqueViolation } from "@/lib/booking-ref";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/nextauth";

export const dynamic = "force-dynamic";

// POST /api/public/bookings — website booking form (no auth, rate limited)
// Creates a PENDING booking; KinZo Care confirms it manually on WhatsApp/phone.
export async function POST(req: NextRequest) {
  const limited = rateLimit(`public-book:${clientIp(req)}`, 5, 60 * 60 * 1000);
  if (limited) return limited;

  const { data, response } = await parseBody(req, publicBookingSchema);
  if (response) return response;

  // Date must be today or later
  const requested = new Date(data.date);
  const todayStart = new Date(); todayStart.setHours(0, 0, 0, 0);
  if (requested.getTime() < todayStart.getTime()) {
    return NextResponse.json({ error: "Please pick today or a future date" }, { status: 400 });
  }

  // If the customer is signed in, link the booking to their account
  const session = await getServerSession(authOptions).catch(() => null);
  const userId = (session?.user as { id?: string } | undefined)?.id ?? null;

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
            familyPhone:  data.familyPhone ?? null,
            hospital:     data.hospital,
            location:     data.location || null,
            date:         requested,
            time:         data.time,
            notes:        data.notes || null,
            status:       "PENDING",
            source:       "website",
            userId,
          },
          select: { id: true, ref: true },
        });

        await prisma.activity.create({
          data: {
            action:   "BOOKING_CREATED",
            entity:   "Booking",
            entityId: booking.id,
            details:  `Website booking ${ref} — ${data.patientName} at ${data.hospital}`,
          },
        });

        return NextResponse.json(
          { success: true, ref: booking.ref, message: "Booking received. We will confirm on WhatsApp shortly." },
          { status: 201 }
        );
      } catch (e) {
        if (isUniqueViolation(e) && attempt < 2) continue; // regenerate ref and retry
        throw e;
      }
    }
    return NextResponse.json({ error: "Could not create booking, please try again" }, { status: 500 });
  } catch (e) {
    log.error("public-bookings", "create failed", e);
    return NextResponse.json({ error: "Could not create booking, please try again" }, { status: 500 });
  }
}
