import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { requireAdmin } from "@/lib/auth";
import { parseBody, connectorSchema } from "@/lib/validation";
import { log } from "@/lib/logger";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  const denied = requireAdmin(req);
  if (denied) return denied;

  try {
    const sp = req.nextUrl.searchParams;
    const status = sp.get("status");
    const search = sp.get("q");

    const where: Record<string, unknown> = {};
    if (status) where.status = status;
    if (search) {
      where.OR = [
        { name:  { contains: search, mode: "insensitive" } },
        { city:  { contains: search, mode: "insensitive" } },
        { phone: { contains: search, mode: "insensitive" } },
      ];
    }

    const connectors = await prisma.connector.findMany({
      where,
      include: { _count: { select: { bookings: true } } },
      orderBy: { name: "asc" },
    });
    return NextResponse.json(connectors);
  } catch (e) {
    log.error("connectors", "list failed", e);
    return NextResponse.json({ error: "Failed to fetch connectors" }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  const denied = requireAdmin(req);
  if (denied) return denied;

  const { data, response } = await parseBody(req, connectorSchema);
  if (response) return response;

  try {
    const { name, phone, languages, city, location, status } = data;

    const connector = await prisma.connector.create({
      data: {
        name,
        phone,
        languages: languages || "English",
        city,
        location: location || null,
        status: status || "AVAILABLE",
      },
    });

    await prisma.activity.create({
      data: {
        action: "CONNECTOR_ADDED",
        entity: "Connector",
        entityId: connector.id,
        details: `New connector ${name} added for ${city}`,
      },
    });

    return NextResponse.json(connector, { status: 201 });
  } catch (e) {
    log.error("connectors", "create failed", e);
    return NextResponse.json({ error: "Failed to create connector" }, { status: 500 });
  }
}
