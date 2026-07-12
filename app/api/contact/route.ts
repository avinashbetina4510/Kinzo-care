import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { requireAdmin } from "@/lib/auth";
import { parseBody, contactSchema } from "@/lib/validation";
import { rateLimit, clientIp } from "@/lib/rate-limit";
import { log } from "@/lib/logger";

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
    return NextResponse.json(contacts);
  } catch (e) {
    log.error("contact", "list failed", e);
    return NextResponse.json({ error: "Failed to fetch contacts" }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  const limited = rateLimit(`contact:${clientIp(req)}`, 5, 60 * 60 * 1000);
  if (limited) return limited;

  const { data, response } = await parseBody(req, contactSchema);
  if (response) return response;

  // Honeypot: bots fill the hidden "website" field — pretend success, store nothing
  if (data.website) return NextResponse.json({ ok: true }, { status: 201 });

  try {
    const { name, phone, email, message, location } = data;

    const contact = await prisma.contact.create({
      data: {
        name,
        phone: phone || null,
        email: email || null,
        message,
        location: location || null,
        source: "website",
      },
    });

    await prisma.activity.create({
      data: {
        action: "CONTACT_RECEIVED",
        entity: "Contact",
        entityId: contact.id,
        details: `New enquiry from ${name}${phone ? ` (${phone})` : ""}`,
      },
    });

    return NextResponse.json(contact, { status: 201 });
  } catch (e) {
    log.error("contact", "create failed", e);
    return NextResponse.json({ error: "Failed to submit contact" }, { status: 500 });
  }
}
