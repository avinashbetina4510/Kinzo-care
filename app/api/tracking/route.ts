import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { requireAdmin } from "@/lib/auth";
import { rateLimit } from "@/lib/rate-limit";
import { log } from "@/lib/logger";

export const dynamic = "force-dynamic";

// GET /api/tracking?ref=KZ-2026-001  → latest ping (admin only)
export async function GET(req: NextRequest) {
  const denied = requireAdmin(req);
  if (denied) return denied;

  try {
    const ref = req.nextUrl.searchParams.get("ref");
    if (!ref) return NextResponse.json({ error: "ref required" }, { status: 400 });

    const booking = await prisma.booking.findUnique({ where: { ref } });
    if (!booking) return NextResponse.json({ error: "Not found" }, { status: 404 });

    const latest = await prisma.locationPing.findFirst({
      where: { bookingId: booking.id },
      orderBy: { createdAt: "desc" },
    });

    return NextResponse.json({ ref, bookingId: booking.id, ping: latest ?? null });
  } catch {
    return NextResponse.json({ error: "Failed" }, { status: 500 });
  }
}

// Haversine distance in km
function haversineKm(lat1: number, lng1: number, lat2: number, lng2: number): number {
  const R = 6371;
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLng = ((lng2 - lng1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos((lat1 * Math.PI) / 180) * Math.cos((lat2 * Math.PI) / 180) * Math.sin(dLng / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

// POST /api/tracking   body: { token, lat, lng, accuracy?, heading?, speed? }
// Auth: connectorToken (the secret from the connector's WhatsApp link)
// The ref is NOT accepted here — the connector's token is the only valid credential.
export async function POST(req: NextRequest) {
  try {
    const { token, lat, lng, accuracy, heading, speed } = await req.json();
    if (!token || typeof token !== "string" || lat == null || lng == null) {
      return NextResponse.json({ error: "token, lat, lng required" }, { status: 400 });
    }
    // Client pings every ~20s; 10/min per token is generous headroom
    const limited = rateLimit(`ping:${token}`, 10, 60 * 1000);
    if (limited) return limited;

    const booking = await prisma.booking.findUnique({ where: { connectorToken: token } });
    if (!booking) return NextResponse.json({ error: "Invalid token" }, { status: 401 });
    if (booking.status !== "IN_PROGRESS") {
      return NextResponse.json({ error: "Booking not in progress" }, { status: 400 });
    }

    // Anti-spoofing: speed check against previous ping
    const prevPing = await prisma.locationPing.findFirst({
      where: { bookingId: booking.id },
      orderBy: { createdAt: "desc" },
    });

    let suspicious = false;
    if (accuracy != null && Number(accuracy) > 500) {
      suspicious = true;
    } else if (prevPing) {
      const deltaMs = Date.now() - new Date(prevPing.createdAt).getTime();
      if (deltaMs > 0) {
        const speedKmh = haversineKm(prevPing.lat, prevPing.lng, Number(lat), Number(lng))
          / (deltaMs / 3_600_000);
        if (speedKmh > 150) suspicious = true;
      }
    }

    const ping = await prisma.locationPing.create({
      data: {
        bookingId:  booking.id,
        lat:        Number(lat),
        lng:        Number(lng),
        accuracy:   accuracy != null ? Number(accuracy) : null,
        heading:    heading  != null ? Number(heading)  : null,
        speed:      speed    != null ? Number(speed)    : null,
        suspicious,
      },
    });

    // Watchdog bookkeeping: freshest signal time; clear a signal-lost alert on recovery
    await prisma.booking.update({
      where: { id: booking.id },
      data:  { lastPingAt: new Date(), ...(booking.signalLostAt ? { signalLostAt: null } : {}) },
    });
    if (booking.signalLostAt) {
      await prisma.activity.create({
        data: {
          action:   "SIGNAL_RESTORED",
          entity:   "Booking",
          entityId: booking.id,
          details:  `${booking.ref} live location restored`,
        },
      });
    }

    // Keep only the last 50 pings per booking
    const old = await prisma.locationPing.findMany({
      where:   { bookingId: booking.id },
      orderBy: { createdAt: "desc" },
      skip:    50,
      select:  { id: true },
    });
    if (old.length > 0) {
      await prisma.locationPing.deleteMany({ where: { id: { in: old.map((p) => p.id) } } });
    }

    return NextResponse.json({ success: true, ping });
  } catch (e) {
    log.error("tracking", "ping failed", e);
    return NextResponse.json({ error: "Failed" }, { status: 500 });
  }
}
