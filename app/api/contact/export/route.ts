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

    const contacts = await prisma.contact.findMany({
      where: {
        ...(from || to ? { createdAt: { ...(from && { gte: from }), ...(to && { lte: to }) } } : {}),
      },
      orderBy: { createdAt: "desc" },
    });

    const header = "Name,Phone,Email,Message,Location,Source,Received\n";
    const rows = contacts.map((c) =>
      [
        `"${c.name}"`,
        c.phone ?? "",
        c.email ?? "",
        `"${(c.message).replace(/"/g, '""')}"`,
        c.location ?? "",
        c.source ?? "",
        new Date(c.createdAt).toISOString(),
      ].join(",")
    ).join("\n");

    return new NextResponse(header + rows, {
      headers: {
        "Content-Type": "text/csv",
        "Content-Disposition": `attachment; filename="kinzo-contacts-${Date.now()}.csv"`,
      },
    });
  } catch (e) {
    return NextResponse.json({ error: "Export failed" }, { status: 500 });
  }
}
