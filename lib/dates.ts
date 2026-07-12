// Single source of truth for the admin panel's date-range presets.
// Previously duplicated (with subtly different behavior) in
// app/api/kpis/route.ts and app/api/bookings/route.ts — notably, kpis'
// version was missing a "last_7" case entirely, so selecting "Last 7" in
// the KPI/Reports range picker silently fell back to all-time data instead
// of filtering. Both now share this.
//
// Returns `undefined` for a bound the caller didn't ask to constrain (no
// `range`/`from`/`to` params at all) — callers that always need concrete
// bounds (e.g. KPI comparisons) should supply their own defaults via
// destructuring, e.g. `const { from = new Date(0), to = new Date() } = ...`.

export const DATE_RANGE_PRESETS = [
  { label: "Today",      value: "today" },
  { label: "Yesterday",  value: "yesterday" },
  { label: "This Week",  value: "this_week" },
  { label: "This Month", value: "this_month" },
  { label: "Last 7",     value: "last_7" },
  { label: "Last 30",    value: "last_30" },
  { label: "Last 90",    value: "last_90" },
  { label: "Custom",     value: "custom" },
] as const;

export type DateRange = { from?: Date; to?: Date };

function startOfDay(d: Date): Date {
  const x = new Date(d);
  x.setHours(0, 0, 0, 0);
  return x;
}
function endOfDay(d: Date): Date {
  const x = new Date(d);
  x.setHours(23, 59, 59, 999);
  return x;
}
function addDays(d: Date, days: number): Date {
  const x = new Date(d);
  x.setDate(x.getDate() + days);
  return x;
}

export function resolveDateRange(sp: URLSearchParams): DateRange {
  const fromParam = sp.get("from");
  const toParam = sp.get("to");
  const preset = sp.get("range");

  if (fromParam || toParam) {
    return {
      from: fromParam ? new Date(fromParam) : undefined,
      to: toParam ? endOfDay(new Date(toParam)) : undefined,
    };
  }

  const now = new Date();
  const todayStart = startOfDay(now);

  switch (preset) {
    case "today":
      return { from: todayStart, to: now };
    case "yesterday": {
      const yStart = addDays(todayStart, -1);
      return { from: yStart, to: new Date(todayStart.getTime() - 1) };
    }
    case "this_week":
      return { from: addDays(todayStart, -todayStart.getDay()), to: now };
    case "this_month":
      return { from: new Date(now.getFullYear(), now.getMonth(), 1), to: now };
    case "last_7":
      return { from: addDays(todayStart, -6), to: now };
    case "last_30":
      return { from: addDays(todayStart, -29), to: now };
    case "last_90":
      return { from: addDays(todayStart, -89), to: now };
    default:
      return {}; // no range requested — unbounded
  }
}
