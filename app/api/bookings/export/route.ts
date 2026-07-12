import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { requireAdmin } from "@/lib/auth";
import { resolveDateRange } from "@/lib/dates";
import { csvResponse } from "@/lib/csv";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  const denied = requireAdmin(req);
  if (denied) return denied;

  try {
    const { from, to } = resolveDateRange(req.nextUrl.searchParams);

    const bookings = await prisma.booking.findMany({
      where: {
        ...(from || to ? { date: { ...(from && { gte: from }), ...(to && { lte: to }) } } : {}),
      },
      include: { connector: { select: { name: true } } },
      orderBy: { date: "desc" },
    });

    const rows = bookings.map((b) => [
      b.ref,
      b.patientName,
      b.patientPhone,
      b.hospital,
      b.location ?? "",
      new Date(b.date).toLocaleDateString("en-IN"),
      b.time,
      b.status,
      b.connector?.name ?? "",
      b.notes ?? "",
      b.source ?? "",
      new Date(b.createdAt).toISOString(),
    ]);

    return csvResponse("kinzo-bookings", [
      "Ref", "Patient Name", "Phone", "Hospital", "Location", "Date", "Time",
      "Status", "Connector", "Notes", "Source", "Created",
    ], rows);
  } catch (e) {
    return NextResponse.json({ error: "Export failed" }, { status: 500 });
  }
}
