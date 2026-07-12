import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { requireAdmin } from "@/lib/auth";
import { resolveDateRange } from "@/lib/dates";

export const dynamic = "force-dynamic";

function getPreviousPeriod(from: Date, to: Date): { from: Date; to: Date } {
  const duration = to.getTime() - from.getTime();
  return {
    from: new Date(from.getTime() - duration),
    to: new Date(from.getTime() - 1),
  };
}

async function getKPIsForPeriod(from: Date, to: Date) {
  const dateFilter = { date: { gte: from, lte: to } };

  const [
    total,
    completed,
    cancelled,
    pending,
    confirmed,
    inProgress,
    connectorCount,
    activeConnectors,
  ] = await Promise.all([
    prisma.booking.count({ where: dateFilter }),
    prisma.booking.count({ where: { ...dateFilter, status: "COMPLETED" } }),
    prisma.booking.count({ where: { ...dateFilter, status: "CANCELLED" } }),
    prisma.booking.count({ where: { ...dateFilter, status: "PENDING" } }),
    prisma.booking.count({ where: { ...dateFilter, status: "CONFIRMED" } }),
    prisma.booking.count({ where: { ...dateFilter, status: "IN_PROGRESS" } }),
    prisma.connector.count(),
    prisma.connector.count({ where: { status: "AVAILABLE" } }),
  ]);

  const days = Math.max(1, Math.ceil((to.getTime() - from.getTime()) / (1000 * 60 * 60 * 24)));
  const completionRate = total > 0 ? Math.round((completed / total) * 100) : 0;
  const cancellationRate = total > 0 ? Math.round((cancelled / total) * 100) : 0;
  const avgPerDay = Math.round((total / days) * 10) / 10;
  const utilization = connectorCount > 0 ? Math.round(((connectorCount - activeConnectors) / connectorCount) * 100) : 0;

  return {
    total,
    completed,
    cancelled,
    pending,
    confirmed,
    inProgress,
    completionRate,
    cancellationRate,
    avgPerDay,
    connectorCount,
    activeConnectors,
    utilization,
  };
}

export async function GET(req: NextRequest) {
  const denied = requireAdmin(req);
  if (denied) return denied;

  try {
    const sp = req.nextUrl.searchParams;
    const compare = sp.get("compare") === "true";

    // KPIs always need concrete bounds (for period-over-period comparison),
    // so default an unbounded resolveDateRange() result to all-time.
    const { from = new Date(0), to = new Date() } = resolveDateRange(sp);
    const current = await getKPIsForPeriod(from, to);

    let previous = null;
    if (compare) {
      const prevPeriod = getPreviousPeriod(from, to);
      previous = await getKPIsForPeriod(prevPeriod.from, prevPeriod.to);
    }

    // Today-specific stats (always)
    const todayStart = new Date(); todayStart.setHours(0, 0, 0, 0);
    const todayBookings = await prisma.booking.count({ where: { date: { gte: todayStart } } });
    const pendingAssignment = await prisma.booking.count({ where: { status: "PENDING", connectorId: null } });

    return NextResponse.json({
      period: { from: from.toISOString(), to: to.toISOString() },
      current,
      previous,
      today: { bookings: todayBookings, pendingAssignment },
    });
  } catch (e) {
    return NextResponse.json({ error: "Failed to compute KPIs" }, { status: 500 });
  }
}
