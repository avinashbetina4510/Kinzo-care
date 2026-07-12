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

    const contacts = await prisma.contact.findMany({
      where: {
        ...(from || to ? { createdAt: { ...(from && { gte: from }), ...(to && { lte: to }) } } : {}),
      },
      orderBy: { createdAt: "desc" },
    });

    const rows = contacts.map((c) => [
      c.name,
      c.phone ?? "",
      c.email ?? "",
      c.message,
      c.location ?? "",
      c.source ?? "",
      new Date(c.createdAt).toISOString(),
    ]);

    return csvResponse("kinzo-contacts", [
      "Name", "Phone", "Email", "Message", "Location", "Source", "Received",
    ], rows);
  } catch (e) {
    return NextResponse.json({ error: "Export failed" }, { status: 500 });
  }
}
