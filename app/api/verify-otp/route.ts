import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { sendTrackingLink } from "@/lib/whatsapp";
import { parseBody, verifyOtpSchema } from "@/lib/validation";
import { rateLimit, clientIp } from "@/lib/rate-limit";
import { log } from "@/lib/logger";
import { timingSafeEqual } from "crypto";

export const dynamic = "force-dynamic";

const MAX_ATTEMPTS = 5;
const LOCKOUT_MS   = 15 * 60 * 1000; // 15 minutes

function safeEqual(a: string, b: string): boolean {
  const ba = Buffer.from(a.padEnd(16, "\0"));
  const bb = Buffer.from(b.padEnd(16, "\0"));
  return timingSafeEqual(ba, bb) && a.length === b.length;
}

// POST /api/verify-otp   body: { token, otp }
//
// Redesigned: verification is keyed on the connector's SECRET token, never the
// public booking ref. Only the person holding the WhatsApp link can attempt
// OTP entry, so outsiders cannot enumerate refs or lock a booking out.
export async function POST(req: NextRequest) {
  const limited = rateLimit(`otp:${clientIp(req)}`, 20, 15 * 60 * 1000);
  if (limited) return limited;

  const { data, response } = await parseBody(req, verifyOtpSchema);
  if (response) return response;

  try {
    const booking = await prisma.booking.findUnique({
      where:   { connectorToken: data.token },
      include: { connector: { select: { id: true, name: true, phone: true } } },
    });
    if (!booking) return NextResponse.json({ error: "Invalid or expired link" }, { status: 401 });
    if (booking.status !== "CONFIRMED") {
      return NextResponse.json({ error: "Booking is not ready for OTP verification" }, { status: 400 });
    }
    if (!booking.otp) {
      return NextResponse.json({ error: "No OTP issued for this booking. Contact KinZo Care." }, { status: 400 });
    }

    // Brute-force lockout (only reachable by the token holder)
    if (booking.otpLockedAt && Date.now() - booking.otpLockedAt.getTime() < LOCKOUT_MS) {
      const remaining = Math.ceil((LOCKOUT_MS - (Date.now() - booking.otpLockedAt.getTime())) / 60000);
      return NextResponse.json(
        { error: `Too many attempts. Try again in ${remaining} minute${remaining !== 1 ? "s" : ""}.` },
        { status: 429 }
      );
    }

    if (!safeEqual(booking.otp, data.otp)) {
      const newAttempts = (booking.otpAttempts ?? 0) + 1;
      await prisma.booking.update({
        where: { id: booking.id },
        data: {
          otpAttempts: newAttempts,
          ...(newAttempts >= MAX_ATTEMPTS && { otpLockedAt: new Date() }),
        },
      });
      const remaining = MAX_ATTEMPTS - newAttempts;
      return NextResponse.json(
        { error: remaining > 0
            ? `Invalid OTP. ${remaining} attempt${remaining !== 1 ? "s" : ""} left.`
            : "OTP locked for 15 minutes. Call KinZo Care if you need help." },
        { status: 401 }
      );
    }

    // Correct — transition to IN_PROGRESS, clear OTP and attempts
    const updated = await prisma.booking.update({
      where: { id: booking.id },
      data: {
        status:        "IN_PROGRESS",
        otpVerifiedAt: new Date(),
        otp:           null,
        otpAttempts:   0,
        otpLockedAt:   null,
      },
      include: { connector: { select: { id: true, name: true, phone: true } } },
    });

    await prisma.activity.create({
      data: {
        action:   "BOOKING_IN_PROGRESS",
        entity:   "Booking",
        entityId: updated.id,
        details:  `${booking.ref} OTP verified — visit started`,
      },
    });

    // Send tracking link to patient + optional family
    if (booking.familyToken && updated.connector?.name) {
      const connName = updated.connector.name;
      sendTrackingLink(booking.patientPhone, booking.patientName, connName, booking.familyToken)
        .catch((e) => log.error("whatsapp", "tracking link to patient failed", e, { ref: booking.ref }));
      if (booking.familyPhone) {
        sendTrackingLink(booking.familyPhone, booking.patientName, connName, booking.familyToken)
          .catch((e) => log.error("whatsapp", "tracking link to family failed", e, { ref: booking.ref }));
      }
    }

    return NextResponse.json({ success: true, booking: { ref: updated.ref, status: updated.status } });
  } catch (e) {
    log.error("verify-otp", "verification failed", e);
    return NextResponse.json({ error: "Verification failed" }, { status: 500 });
  }
}
