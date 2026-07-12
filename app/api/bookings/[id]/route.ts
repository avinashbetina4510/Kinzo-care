import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { requireAdmin } from "@/lib/auth";
import { generateToken, generateOtp } from "@/lib/tokens";
import { sendOtpToCustomer, sendConnectorLink } from "@/lib/whatsapp";
import { parseBody, adminBookingUpdateSchema } from "@/lib/validation";
import { log } from "@/lib/logger";

export async function GET(req: NextRequest, { params }: { params: { id: string } }) {
  const denied = requireAdmin(req);
  if (denied) return denied;

  try {
    const booking = await prisma.booking.findUnique({
      where:   { id: params.id },
      include: { connector: { select: { id: true, name: true, phone: true } } },
    });
    if (!booking) return NextResponse.json({ error: "Not found" }, { status: 404 });
    return NextResponse.json(booking);
  } catch (e) {
    log.error("bookings", "fetch failed", e, { id: params.id });
    return NextResponse.json({ error: "Failed to fetch booking" }, { status: 500 });
  }
}

export async function PUT(req: NextRequest, { params }: { params: { id: string } }) {
  const denied = requireAdmin(req);
  if (denied) return denied;

  const { data: body, response } = await parseBody(req, adminBookingUpdateSchema);
  if (response) return response;

  try {
    const {
      patientName, patientPhone, hospital, location, date, time,
      status, connectorId, notes, source, familyPhone,
    } = body;

    const prev = await prisma.booking.findUnique({
      where:   { id: params.id },
      include: { connector: { select: { id: true, name: true, phone: true } } },
    });
    if (!prev) return NextResponse.json({ error: "Not found" }, { status: 404 });

    const becomingConfirmed  = status === "CONFIRMED"  && prev.status !== "CONFIRMED";
    const becomingCompleted  = status === "COMPLETED"  && prev.status !== "COMPLETED";

    // Family number is mandatory before confirmation — it receives live tracking
    // and the automatic emergency alert if the connector's signal is lost mid-ride.
    if (becomingConfirmed) {
      const finalFamilyPhone = familyPhone !== undefined ? familyPhone : prev.familyPhone;
      if (!finalFamilyPhone) {
        return NextResponse.json(
          { error: "Family phone is required before confirming — it receives live tracking and emergency alerts" },
          { status: 400 }
        );
      }
    }

    // Auto-generate OTP + tokens when first moving to CONFIRMED
    const newOtp            = becomingConfirmed && !prev.otp            ? generateOtp() : undefined;
    const newConnectorToken = becomingConfirmed && !prev.connectorToken ? generateToken() : undefined;
    const newFamilyToken    = becomingConfirmed && !prev.familyToken    ? generateToken() : undefined;

    const booking = await prisma.booking.update({
      where: { id: params.id },
      data: {
        ...(patientName  !== undefined && { patientName }),
        ...(patientPhone !== undefined && { patientPhone }),
        ...(hospital     !== undefined && { hospital }),
        ...(location     !== undefined && { location }),
        ...(date         !== undefined && { date: new Date(date) }),
        ...(time         !== undefined && { time }),
        ...(status       !== undefined && { status }),
        ...(connectorId  !== undefined && { connectorId: connectorId || null }),
        ...(notes        !== undefined && { notes }),
        ...(source       !== undefined && { source }),
        ...(familyPhone  !== undefined && { familyPhone: familyPhone || null }),
        ...(newOtp             && { otp: newOtp }),
        ...(newConnectorToken  && { connectorToken: newConnectorToken }),
        ...(newFamilyToken     && { familyToken:    newFamilyToken }),
        // On manual COMPLETED transition, revoke connector token and stamp completion
        ...(becomingCompleted  && { connectorToken: null, completedAt: new Date() }),
      },
      include: { connector: { select: { id: true, name: true, phone: true } } },
    });

    if (status && status !== prev.status) {
      await prisma.activity.create({
        data: {
          action:   `BOOKING_${status}`,
          entity:   "Booking",
          entityId: booking.id,
          details:  `${booking.ref} status changed to ${status}`,
        },
      });
    }

    // Send WhatsApp messages on CONFIRMED
    if (becomingConfirmed) {
      const otp     = newOtp            ?? prev.otp            ?? "";
      const ctToken = newConnectorToken ?? booking.connectorToken ?? "";
      const phone   = patientPhone ?? prev.patientPhone;
      const name    = patientName  ?? prev.patientName;
      const hosp    = hospital     ?? prev.hospital;
      const t       = time         ?? prev.time;

      sendOtpToCustomer(phone, name, booking.ref, otp).catch(console.error);

      const conn = booking.connector ?? prev.connector;
      if (conn?.phone && ctToken) {
        sendConnectorLink(conn.phone, conn.name, hosp, t, booking.ref, ctToken)
          .catch(console.error);
      }
    }

    return NextResponse.json(booking);
  } catch (e) {
    log.error("bookings", "update failed", e, { id: params.id });
    return NextResponse.json({ error: "Failed to update booking" }, { status: 500 });
  }
}

export async function DELETE(req: NextRequest, { params }: { params: { id: string } }) {
  const denied = requireAdmin(req);
  if (denied) return denied;

  try {
    const booking = await prisma.booking.findUnique({ where: { id: params.id } });
    if (!booking) return NextResponse.json({ error: "Not found" }, { status: 404 });

    await prisma.booking.delete({ where: { id: params.id } });

    await prisma.activity.create({
      data: {
        action:   "BOOKING_DELETED",
        entity:   "Booking",
        entityId: params.id,
        details:  `Booking ${booking.ref} deleted`,
      },
    });

    return NextResponse.json({ success: true });
  } catch (e) {
    log.error("bookings", "delete failed", e, { id: params.id });
    return NextResponse.json({ error: "Failed to delete booking" }, { status: 500 });
  }
}
