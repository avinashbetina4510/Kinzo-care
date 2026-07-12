import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { requireAdmin } from "@/lib/auth";
import { parseBody, connectorUpdateSchema } from "@/lib/validation";
import { log } from "@/lib/logger";

export async function GET(req: NextRequest, { params }: { params: { id: string } }) {
  const denied = requireAdmin(req);
  if (denied) return denied;
  try {
    const connector = await prisma.connector.findUnique({
      where: { id: params.id },
      include: { bookings: { orderBy: { date: "desc" }, take: 10 } },
    });
    if (!connector) return NextResponse.json({ error: "Not found" }, { status: 404 });
    return NextResponse.json(connector);
  } catch (e) {
    log.error("connectors", "fetch failed", e, { id: params.id });
    return NextResponse.json({ error: "Failed to fetch connector" }, { status: 500 });
  }
}

export async function PUT(req: NextRequest, { params }: { params: { id: string } }) {
  const denied = requireAdmin(req);
  if (denied) return denied;

  const { data, response } = await parseBody(req, connectorUpdateSchema);
  if (response) return response;

  try {
    const { name, phone, languages, city, location, status } = data;

    const connector = await prisma.connector.update({
      where: { id: params.id },
      data: {
        ...(name !== undefined && { name }),
        ...(phone !== undefined && { phone }),
        ...(languages !== undefined && { languages }),
        ...(city !== undefined && { city }),
        ...(location !== undefined && { location }),
        ...(status !== undefined && { status }),
      },
    });

    await prisma.activity.create({
      data: {
        action: "CONNECTOR_UPDATED",
        entity: "Connector",
        entityId: connector.id,
        details: `Connector ${connector.name} updated`,
      },
    });

    return NextResponse.json(connector);
  } catch (e) {
    log.error("connectors", "update failed", e, { id: params.id });
    return NextResponse.json({ error: "Failed to update connector" }, { status: 500 });
  }
}

export async function DELETE(req: NextRequest, { params }: { params: { id: string } }) {
  const denied = requireAdmin(req);
  if (denied) return denied;
  try {
    const connector = await prisma.connector.findUnique({ where: { id: params.id } });
    if (!connector) return NextResponse.json({ error: "Not found" }, { status: 404 });

    await prisma.connector.delete({ where: { id: params.id } });

    await prisma.activity.create({
      data: {
        action: "CONNECTOR_REMOVED",
        entity: "Connector",
        entityId: params.id,
        details: `Connector ${connector.name} removed`,
      },
    });

    return NextResponse.json({ success: true });
  } catch (e) {
    log.error("connectors", "delete failed", e, { id: params.id });
    return NextResponse.json({ error: "Failed to delete connector" }, { status: 500 });
  }
}
