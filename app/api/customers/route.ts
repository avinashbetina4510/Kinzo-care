import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { requireAdmin } from "@/lib/auth";
import { log } from "@/lib/logger";

export const dynamic = "force-dynamic";

// GET /api/customers?phone=...  or  ?email=...   (admin only)
//
// Customer 360 view: every record the business itself holds about this person —
// account (if they signed in with Google), bookings matched by phone,
// feedback on those bookings, incidents, and contact-form enquiries.
// DPDP note: this shows only first-party data KinZo Care collected directly.
export async function GET(req: NextRequest) {
  const denied = requireAdmin(req);
  if (denied) return denied;

  try {
    const phoneRaw = req.nextUrl.searchParams.get("phone");
    const email    = req.nextUrl.searchParams.get("email");
    if (!phoneRaw && !email) {
      return NextResponse.json({ error: "phone or email required" }, { status: 400 });
    }

    // Normalize to the last 10 digits so +91 / spaces / dashes all match
    const last10 = phoneRaw ? phoneRaw.replace(/\D/g, "").slice(-10) : null;

    // Account, if one exists
    const user = await prisma.user.findFirst({
      where: {
        OR: [
          ...(email ? [{ email }] : []),
          ...(last10 ? [{ phone: { endsWith: last10 } }] : []),
        ],
      },
      select: { id: true, name: true, email: true, image: true, phone: true, createdAt: true },
    });

    // Bookings matched by account link or phone (patient or family number)
    const bookings = await prisma.booking.findMany({
      where: {
        OR: [
          ...(user ? [{ userId: user.id }] : []),
          ...(last10
            ? [{ patientPhone: { endsWith: last10 } }, { familyPhone: { endsWith: last10 } }]
            : []),
        ],
      },
      orderBy: { date: "desc" },
      take: 100,
      select: {
        id: true, ref: true, patientName: true, patientPhone: true, familyPhone: true,
        hospital: true, date: true, time: true, status: true, source: true,
        createdAt: true, completedAt: true, userId: true,
        connector: { select: { name: true } },
        feedback:  { select: { rating: true, comment: true, createdAt: true } },
        incidents: { select: { id: true, type: true, status: true, reportedBy: true, notes: true, createdAt: true } },
      },
    });

    // Contact-form enquiries
    const contacts = await prisma.contact.findMany({
      where: {
        OR: [
          ...(email ? [{ email }] : []),
          ...(last10 ? [{ phone: { endsWith: last10 } }] : []),
        ],
      },
      orderBy: { createdAt: "desc" },
      take: 20,
    });

    // Rollups for the header
    const completed = bookings.filter((b) => b.status === "COMPLETED").length;
    const ratings = bookings.flatMap((b) => b.feedback.map((f) => f.rating));
    const avgRating = ratings.length ? ratings.reduce((s, r) => s + r, 0) / ratings.length : null;
    const openIncidents = bookings.flatMap((b) => b.incidents).filter((i) => i.status === "OPEN").length;

    return NextResponse.json({
      query: { phone: last10, email },
      user: user ?? null,
      stats: {
        totalBookings: bookings.length,
        completed,
        avgRating: avgRating != null ? Math.round(avgRating * 10) / 10 : null,
        openIncidents,
        enquiries: contacts.length,
      },
      bookings,
      contacts,
    });
  } catch (e) {
    log.error("customers", "lookup failed", e);
    return NextResponse.json({ error: "Failed to load customer" }, { status: 500 });
  }
}
