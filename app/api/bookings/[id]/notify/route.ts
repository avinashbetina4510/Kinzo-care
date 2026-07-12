import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { requireAdmin } from "@/lib/auth";
import { generateOtp } from "@/lib/tokens";
import { sendOtpToCustomer, sendConnectorLink } from "@/lib/whatsapp";
import { log } from "@/lib/logger";

export const dynamic = "force-dynamic";

// POST /api/bookings/[id]/notify — admin: resend the OTP to the patient and
// the visit link to the connector for a CONFIRMED booking. Regenerates the OTP
// if it was cleared, and resets any lockout so a fresh start is possible.
export async function POST(req: NextRequest, { params }: { params: { id: string } }) {
  const denied = requireAdmin(req);
  if (denied) return denied;

  try {
    const booking = await prisma.booking.findUnique({
      where:   { id: params.id },
      include: { connector: { select: { name: true, phone: true } } },
    });
    if (!booking) return NextResponse.json({ error: "Not found" }, { status: 404 });
    if (booking.status !== "CONFIRMED") {
      return NextResponse.json({ error: "Only CONFIRMED bookings can be re-notified" }, { status: 400 });
    }

    let otp = booking.otp;
    if (!otp) {
      otp = generateOtp();
    }
    const updated = await prisma.booking.update({
      where: { id: booking.id },
      data:  { otp, otpAttempts: 0, otpLockedAt: null },
    });

    sendOtpToCustomer(booking.patientPhone, booking.patientName, booking.ref, otp)
      .catch((e) => log.error("whatsapp", "resend OTP failed", e, { ref: booking.ref }));

    if (booking.connector?.phone && booking.connectorToken) {
      sendConnectorLink(
        booking.connector.phone, booking.connector.name, booking.hospital,
        booking.time, booking.ref, booking.connectorToken
      ).catch((e) => log.error("whatsapp", "resend connector link failed", e, { ref: booking.ref }));
    }

    await prisma.activity.create({
      data: {
        action:   "BOOKING_RENOTIFIED",
        entity:   "Booking",
        entityId: booking.id,
        details:  `${booking.ref} OTP and links resent`,
      },
    });

    return NextResponse.json({ success: true, otp: updated.otp });
  } catch (e) {
    log.error("bookings", "notify failed", e, { id: params.id });
    return NextResponse.json({ error: "Failed to resend notifications" }, { status: 500 });
  }
}
