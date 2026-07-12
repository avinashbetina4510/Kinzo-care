import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { requireAdmin } from "@/lib/auth";
import { parseBody, feedbackSchema } from "@/lib/validation";
import { rateLimit, clientIp } from "@/lib/rate-limit";
import { log } from "@/lib/logger";

export const dynamic = "force-dynamic";

const FEEDBACK_WINDOW_MS = 48 * 60 * 60 * 1000; // family link lifetime after completion

// GET /api/feedback — admin: all feedback with booking context
export async function GET(req: NextRequest) {
  const denied = requireAdmin(req);
  if (denied) return denied;

  try {
    const feedback = await prisma.feedback.findMany({
      orderBy: { createdAt: "desc" },
      take: 500,
      include: {
        booking: { select: { ref: true, patientName: true, hospital: true, connector: { select: { name: true } } } },
      },
    });
    return NextResponse.json(feedback);
  } catch (e) {
    log.error("feedback", "list failed", e);
    return NextResponse.json({ error: "Failed to fetch feedback" }, { status: 500 });
  }
}

// POST /api/feedback   body: { token (familyToken), rating 1-5, comment? }
// Allowed only after completion, within the 48h family-link window, once per booking.
export async function POST(req: NextRequest) {
  const limited = rateLimit(`feedback:${clientIp(req)}`, 10, 60 * 60 * 1000);
  if (limited) return limited;

  const { data, response } = await parseBody(req, feedbackSchema);
  if (response) return response;

  try {
    const booking = await prisma.booking.findUnique({ where: { familyToken: data.token } });
    if (!booking) return NextResponse.json({ error: "Invalid link" }, { status: 401 });
    if (booking.status !== "COMPLETED") {
      return NextResponse.json({ error: "Feedback opens after the visit is complete" }, { status: 400 });
    }
    if (booking.completedAt && Date.now() - booking.completedAt.getTime() > FEEDBACK_WINDOW_MS) {
      return NextResponse.json({ error: "This link has expired" }, { status: 410 });
    }

    const existing = await prisma.feedback.findUnique({
      where: { bookingId_byRole: { bookingId: booking.id, byRole: "FAMILY" } },
    });
    if (existing) {
      return NextResponse.json({ error: "Feedback already submitted for this visit" }, { status: 409 });
    }

    const feedback = await prisma.feedback.create({
      data: {
        bookingId: booking.id,
        rating:    data.rating,
        comment:   data.comment || null,
        byRole:    "FAMILY",
      },
    });

    await prisma.activity.create({
      data: {
        action:   "FEEDBACK_RECEIVED",
        entity:   "Feedback",
        entityId: feedback.id,
        details:  `${booking.ref} rated ${data.rating}/5${data.comment ? ` — "${data.comment.slice(0, 80)}"` : ""}`,
      },
    });

    return NextResponse.json({ success: true }, { status: 201 });
  } catch (e) {
    log.error("feedback", "create failed", e);
    return NextResponse.json({ error: "Failed to submit feedback" }, { status: 500 });
  }
}
