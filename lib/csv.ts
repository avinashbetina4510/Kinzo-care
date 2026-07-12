import { NextResponse } from "next/server";

// Shared CSV builder — replaces three near-identical, subtly-incorrect
// inline builders (bookings/connectors/contact export routes) that each
// quoted a different subset of fields and only escaped internal quotes on
// one or two "risky" columns. Always quoting + escaping every field is the
// only version that's actually safe for arbitrary user-entered text (a
// hospital or location name containing a comma or a quote character would
// have silently corrupted the old exports).
function csvField(value: unknown): string {
  const s = value === null || value === undefined ? "" : String(value);
  return `"${s.replace(/"/g, '""')}"`;
}

export function toCsv(headers: string[], rows: unknown[][]): string {
  const lines = [headers, ...rows].map((row) => row.map(csvField).join(","));
  return lines.join("\n");
}

export function csvResponse(filenamePrefix: string, headers: string[], rows: unknown[][]) {
  return new NextResponse(toCsv(headers, rows), {
    headers: {
      "Content-Type": "text/csv",
      "Content-Disposition": `attachment; filename="${filenamePrefix}-${Date.now()}.csv"`,
    },
  });
}
