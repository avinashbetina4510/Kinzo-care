import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { requireAdmin } from "@/lib/auth";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  const denied = requireAdmin(req);
  if (denied) return denied;

  try {
    const sp = req.nextUrl.searchParams;
    const from = sp.get("from") ? new Date(sp.get("from")!) : undefined;
    const to = sp.get("to") ? new Date(sp.get("to")! + "T23:59:59") : undefined;

    const bookings = await prisma.booking.findMany({
      where: {
        ...(from || to ? { date: { ...(from && { gte: from }), ...(to && { lte: to }) } } : {}),
      },
      include: { connector: { select: { name: true } } },
      orderBy: { date: "desc" },
    });

    const header = "Ref,Patient Name,Phone,Hospital,Location,Date,Time,Status,Connector,Notes,Source,Created\n";
    const rows = bookings.map((b) =>
      [
        b.ref,
        `"${b.patientName}"`,
        b.patientPhone,
        `"${b.hospital}"`,
        b.location ?? "",
        new Date(b.date).toLocaleDateString("en-IN"),
        b.time,
        b.status,
        b.connector?.name ?? "",
        `"${(b.notes ?? "").replace(/"/g, '""')}"`,
        b.source ?? "",
        new Date(b.createdAt).toISOString(),
      ].join(",")
    ).join("\n");

    return new NextResponse(header + rows, {
      headers: {
        "Content-Type": "text/csv",
        "Content-Disposition": `attachment; filename="kinzo-bookings-${Date.now()}.csv"`,
      },
    });
  } catch (e) {
    return NextResponse.json({ error: "Export failed" }, { status: 500 });
  }
}
