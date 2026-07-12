import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { requireAdmin } from "@/lib/auth";
import { parseBody, incidentCreateSchema, incidentUpdateSchema } from "@/lib/validation";
import { rateLimit, clientIp } from "@/lib/rate-limit";
import { log } from "@/lib/logger";

export const dynamic = "force-dynamic";

// GET /api/incidents?status=OPEN — admin only
export async function GET(req: NextRequest) {
  const denied = requireAdmin(req);
  if (denied) return denied;

  try {
    const status = req.nextUrl.searchParams.get("status");
    const incidents = await prisma.incident.findMany({
      where:   status ? { status } : undefined,
      orderBy: [{ status: "asc" }, { createdAt: "desc" }], // OPEN sorts before RESOLVED
      take:    200,
      include: { booking: { select: { ref: true, patientName: true, hospital: true, connector: { select: { name: true } } } } },
    });
    return NextResponse.json(incidents);
  } catch (e) {
    log.error("incidents", "list failed", e);
    return NextResponse.json({ error: "Failed to fetch incidents" }, { status: 500 });
  }
}

// POST /api/incidents
// Three callers, three credentials:
//   connector — { token: connectorToken, notes, lat?, lng? }        (booking IN_PROGRESS)
//   family    — { familyToken, notes }                              (active or recently completed booking)
//   admin     — { bookingId, notes, type? }                         (valid admin session)
export async function POST(req: NextRequest) {
  const limited = rateLimit(`incident:${clientIp(req)}`, 10, 60 * 60 * 1000);
  if (limited) return limited;

  const { data, response } = await parseBody(req, incidentCreateSchema);
  if (response) return response;

  try {
    let bookingId: string | null = null;
    let reportedBy = "";

    if (data.token) {
      const booking = await prisma.booking.findFirst({
        where: { connectorToken: data.token, status: { in: ["CONFIRMED", "IN_PROGRESS"] } },
      });
      if (!booking) return NextResponse.json({ error: "Invalid or expired link" }, { status: 401 });
      bookingId = booking.id;
      reportedBy = "CONNECTOR";
    } else if (data.familyToken) {
      const booking = await prisma.booking.findUnique({ where: { familyToken: data.familyToken } });
      if (!booking) return NextResponse.json({ error: "Invalid or expired link" }, { status: 401 });
      bookingId = booking.id;
      reportedBy = "FAMILY";
    } else {
      const denied = requireAdmin(req);
      if (denied) return denied;
      if (!data.bookingId) return NextResponse.json({ error: "bookingId required" }, { status: 400 });
      const booking = await prisma.booking.findUnique({ where: { id: data.bookingId } });
      if (!booking) return NextResponse.json({ error: "Booking not found" }, { status: 404 });
      bookingId = booking.id;
      reportedBy = "ADMIN";
    }

    const incident = await prisma.incident.create({
      data: {
        bookingId: bookingId!,
        reportedBy,
        type:  data.type ?? "EMERGENCY",
        notes: data.notes,
        lat:   data.lat ?? null,
        lng:   data.lng ?? null,
      },
      include: { booking: { select: { ref: true, patientName: true, hospital: true } } },
    });

    await prisma.activity.create({
      data: {
        action:   incident.type === "EMERGENCY" ? "EMERGENCY_REPORTED" : "ISSUE_REPORTED",
        entity:   "Incident",
        entityId: incident.id,
        details:  `[${incident.booking.ref}] ${reportedBy}: ${data.notes.slice(0, 120)}`,
      },
    });

    return NextResponse.json({ success: true, incident }, { status: 201 });
  } catch (e) {
    log.error("incidents", "create failed", e);
    return NextResponse.json({ error: "Failed to report incident" }, { status: 500 });
  }
}

// PATCH /api/incidents — admin: acknowledge or resolve
export async function PATCH(req: NextRequest) {
  const denied = requireAdmin(req);
  if (denied) return denied;

  const { data, response } = await parseBody(req, incidentUpdateSchema);
  if (response) return response;

  try {
    const incident = await prisma.incident.update({
      where: { id: data.id },
      data: {
        status:         data.status,
        resolutionNote: data.resolutionNote ?? undefined,
        resolvedAt:     data.status === "RESOLVED" ? new Date() : null,
      },
      include: { booking: { select: { ref: true } } },
    });

    await prisma.activity.create({
      data: {
        action:   `INCIDENT_${data.status}`,
        entity:   "Incident",
        entityId: incident.id,
        details:  `[${incident.booking.ref}] incident marked ${data.status}`,
      },
    });

    return NextResponse.json(incident);
  } catch (e) {
    log.error("incidents", "update failed", e);
    return NextResponse.json({ error: "Failed to update incident" }, { status: 500 });
  }
}
