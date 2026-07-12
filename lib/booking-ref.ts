import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/db";

/** Next sequential booking ref for the current year, e.g. KZ-2026-014 */
export async function generateBookingRef(): Promise<string> {
  const year = new Date().getFullYear();
  const last = await prisma.booking.findFirst({
    where:   { ref: { startsWith: `KZ-${year}-` } },
    orderBy: { ref: "desc" },
    select:  { ref: true },
  });
  const nextNum = last ? parseInt(last.ref.split("-")[2] ?? "0", 10) + 1 : 1;
  return `KZ-${year}-${String(nextNum).padStart(3, "0")}`;
}

export function isUniqueViolation(e: unknown): boolean {
  return e instanceof Prisma.PrismaClientKnownRequestError && e.code === "P2002";
}
