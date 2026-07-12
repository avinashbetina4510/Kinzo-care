import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { requireAdmin } from "@/lib/auth";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  const denied = requireAdmin(req);
  if (denied) return denied;

  try {
    const limit = Math.min(parseInt(req.nextUrl.searchParams.get("limit") ?? "50", 10), 200);
    const activity = await prisma.activity.findMany({
      orderBy: { createdAt: "desc" },
      take: limit,
    });
    return NextResponse.json(activity);
  } catch {
    return NextResponse.json({ error: "Failed to fetch activity" }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  const denied = requireAdmin(req);
  if (denied) return denied;

  try {
    const body = await req.json();
    const { action, entity, entityId, details } = body;

    if (!action || !entity) {
      return NextResponse.json({ error: "action and entity required" }, { status: 400 });
    }

    const entry = await prisma.activity.create({
      data: {
        action:   String(action).slice(0, 60),
        entity:   String(entity).slice(0, 60),
        entityId: entityId ?? null,
        details:  details ? String(details).slice(0, 500) : null,
      },
    });
    return NextResponse.json(entry, { status: 201 });
  } catch {
    return NextResponse.json({ error: "Failed to log activity" }, { status: 500 });
  }
}
