import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { requireAdmin } from "@/lib/auth";
import { csvResponse } from "@/lib/csv";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  const denied = requireAdmin(req);
  if (denied) return denied;

  try {
    const connectors = await prisma.connector.findMany({
      include: { _count: { select: { bookings: true } } },
      orderBy: { name: "asc" },
    });

    const rows = connectors.map((c) => [
      c.name,
      c.phone,
      c.languages,
      c.city,
      c.location ?? "",
      c.status,
      c._count.bookings,
      new Date(c.createdAt).toISOString(),
    ]);

    return csvResponse("kinzo-connectors", [
      "Name", "Phone", "Languages", "City", "Location", "Status", "Total Bookings", "Added",
    ], rows);
  } catch (e) {
    return NextResponse.json({ error: "Export failed" }, { status: 500 });
  }
}
