import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { requireAdmin } from "@/lib/auth";

export const dynamic = "force-dynamic";

export async function GET(_req: NextRequest) {
  const denied = requireAdmin(_req);
  if (denied) return denied;

  try {
    const connectors = await prisma.connector.findMany({
      include: { _count: { select: { bookings: true } } },
      orderBy: { name: "asc" },
    });

    const header = "Name,Phone,Languages,City,Location,Status,Total Bookings,Added\n";
    const rows = connectors.map((c) =>
      [
        `"${c.name}"`,
        c.phone,
        `"${c.languages}"`,
        c.city,
        c.location ?? "",
        c.status,
        c._count.bookings,
        new Date(c.createdAt).toISOString(),
      ].join(",")
    ).join("\n");

    return new NextResponse(header + rows, {
      headers: {
        "Content-Type": "text/csv",
        "Content-Disposition": `attachment; filename="kinzo-connectors-${Date.now()}.csv"`,
      },
    });
  } catch (e) {
    return NextResponse.json({ error: "Export failed" }, { status: 500 });
  }
}
