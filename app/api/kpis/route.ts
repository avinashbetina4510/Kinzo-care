import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { requireAdmin } from "@/lib/auth";

export const dynamic = "force-dynamic";

function buildDateRange(sp: URLSearchParams): { from: Date; to: Date } {
  const rangePreset = sp.get("range");
  const fromParam = sp.get("from");
  const toParam = sp.get("to");

  const now = new Date();
  const todayStart = new Date(now); todayStart.setHours(0, 0, 0, 0);

  if (fromParam && toParam) {
    const to = new Date(toParam); to.setHours(23, 59, 59, 999);
    return { from: new Date(fromParam), to };
  }

  switch (rangePreset) {
    case "today":
      return { from: todayStart, to: now };
    case "yesterday": {
      const yStart = new Date(todayStart); yStart.setDate(yStart.getDate() - 1);
      const yEnd = new Date(todayStart); yEnd.setMilliseconds(-1);
      return { from: yStart, to: yEnd };
    }
    case "this_week": {
      const wStart = new Date(todayStart); wStart.setDate(wStart.getDate() - wStart.getDay());
      return { from: wStart, to: now };
    }
    case "last_week": {
      const lwEnd = new Date(todayStart); lwEnd.setDate(lwEnd.getDate() - lwEnd.getDay()); lwEnd.setMilliseconds(-1);
      const lwStart = new Date(lwEnd); lwStart.setDate(lwStart.getDate() - 6); lwStart.setHours(0,0,0,0);
      return { from: lwStart, to: lwEnd };
    }
    case "this_month": {
      const mStart = new Date(now.getFullYear(), now.getMonth(), 1);
      return { from: mStart, to: now };
    }
    case "last_30": {
      const l30 = new Date(todayStart); l30.setDate(l30.getDate() - 29);
      return { from: l30, to: now };
    }
    case "last_90": {
      const l90 = new Date(todayStart); l90.setDate(l90.getDate() - 89);
      return { from: l90, to: now };
    }
    default: {
      // All time
      return { from: new Date("2020-01-01"), to: now };
    }
  }
}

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

    const { from, to } = buildDateRange(sp);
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
