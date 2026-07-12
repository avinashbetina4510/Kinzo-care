import { z } from "zod";
import { NextResponse } from "next/server";

// ─── Reusable field schemas ───────────────────────────────────────────────────

// Indian mobile: 10 digits starting 6-9, optional +91 / 91 prefix, spaces and dashes tolerated
export const phoneSchema = z
  .string()
  .trim()
  .transform((v) => v.replace(/[\s\-()]/g, ""))
  .refine(
    (v) => /^(\+?91)?[6-9]\d{9}$/.test(v) || /^\+[1-9]\d{6,14}$/.test(v),
    "Enter a valid phone number"
  );

export const dateSchema = z
  .string()
  .refine((v) => !Number.isNaN(new Date(v).getTime()), "Invalid date");

const bookingStatuses = ["PENDING", "CONFIRMED", "IN_PROGRESS", "COMPLETED", "CANCELLED"] as const;
const connectorStatuses = ["AVAILABLE", "ON_VISIT", "OFF_DUTY"] as const;

// ─── Request body schemas ─────────────────────────────────────────────────────

export const publicBookingSchema = z.object({
  patientName:  z.string().trim().min(2, "Name is too short").max(100),
  patientPhone: phoneSchema,
  // Mandatory: the family number receives live tracking and automatic emergency alerts
  familyPhone:  phoneSchema,
  hospital:     z.string().trim().min(2, "Hospital is required").max(200),
  location:     z.string().trim().max(200).optional(),
  date:         dateSchema,
  time:         z.string().trim().min(1, "Time is required").max(30),
  notes:        z.string().trim().max(1000).optional(),
});

export const adminBookingCreateSchema = publicBookingSchema.extend({
  connectorId: z.string().max(50).optional().or(z.literal("").transform(() => undefined)),
  source:      z.enum(["website", "whatsapp", "phone", "admin"]).optional(),
  status:      z.enum(bookingStatuses).optional(),
});

export const adminBookingUpdateSchema = z.object({
  patientName:  z.string().trim().min(2).max(100).optional(),
  patientPhone: phoneSchema.optional(),
  familyPhone:  phoneSchema.optional().or(z.literal("").transform(() => null)).nullable().optional(),
  hospital:     z.string().trim().min(2).max(200).optional(),
  location:     z.string().trim().max(200).nullable().optional(),
  date:         dateSchema.optional(),
  time:         z.string().trim().min(1).max(30).optional(),
  status:       z.enum(bookingStatuses).optional(),
  connectorId:  z.string().max(50).nullable().optional().or(z.literal("").transform(() => null)),
  notes:        z.string().trim().max(1000).nullable().optional(),
  source:       z.enum(["website", "whatsapp", "phone", "admin"]).optional(),
});

export const connectorSchema = z.object({
  name:      z.string().trim().min(2).max(100),
  phone:     phoneSchema,
  languages: z.string().trim().min(1).max(200),
  city:      z.string().trim().min(1).max(100),
  location:  z.string().trim().max(200).optional().or(z.literal("").transform(() => undefined)),
  status:    z.enum(connectorStatuses).optional(),
});

// PUT /api/connectors/[id] — same shape, every field optional. `languages`
// accepts either a comma-joined string or a string array (the admin UI
// sends both depending on the form control) and normalizes to a string.
export const connectorUpdateSchema = z.object({
  name:      z.string().trim().min(2).max(100).optional(),
  phone:     phoneSchema.optional(),
  languages: z
    .union([z.string(), z.array(z.string())])
    .transform((v) => (Array.isArray(v) ? v.join(",") : v))
    .refine((v) => v.trim().length > 0, "Languages cannot be empty")
    .optional(),
  city:     z.string().trim().min(1).max(100).optional(),
  location: z.string().trim().max(200).nullable().optional().or(z.literal("").transform(() => null)),
  status:   z.enum(connectorStatuses).optional(),
});

export const contactSchema = z.object({
  name:     z.string().trim().min(2, "Name is too short").max(100),
  phone:    phoneSchema.optional().or(z.literal("").transform(() => undefined)),
  email:    z.string().trim().email().max(200).optional().or(z.literal("").transform(() => undefined)),
  message:  z.string().trim().min(5, "Message is too short").max(2000),
  location: z.string().trim().max(200).optional(),
  website:  z.string().max(0).optional(), // honeypot — must be empty
});

export const verifyOtpSchema = z.object({
  token: z.string().trim().min(16).max(64),
  otp:   z.string().trim().regex(/^\d{6}$/, "OTP must be 6 digits"),
});

export const feedbackSchema = z.object({
  token:   z.string().trim().min(16).max(64),
  rating:  z.number().int().min(1).max(5),
  comment: z.string().trim().max(1000).optional(),
});

export const incidentCreateSchema = z.object({
  token:       z.string().trim().min(16).max(64).optional(), // connectorToken
  familyToken: z.string().trim().min(16).max(64).optional(),
  bookingId:   z.string().max(50).optional(),                // admin path
  type:        z.enum(["EMERGENCY", "ISSUE"]).optional(),
  notes:       z.string().trim().min(3, "Describe the issue").max(2000),
  lat:         z.number().optional(),
  lng:         z.number().optional(),
});

export const incidentUpdateSchema = z.object({
  id:             z.string().min(1).max(50),
  status:         z.enum(["OPEN", "ACKNOWLEDGED", "RESOLVED"]),
  resolutionNote: z.string().trim().max(1000).optional(),
});

// ─── Helper ───────────────────────────────────────────────────────────────────

/** Parse a request body against a schema. Returns { data } or { response } (400). */
export async function parseBody<T extends z.ZodTypeAny>(
  req: Request,
  schema: T
): Promise<{ data: z.infer<T>; response: null } | { data: null; response: NextResponse }> {
  let raw: unknown;
  try {
    raw = await req.json();
  } catch {
    return { data: null, response: NextResponse.json({ error: "Invalid JSON body" }, { status: 400 }) };
  }
  const result = schema.safeParse(raw);
  if (!result.success) {
    const first = result.error.issues[0];
    const msg = first ? `${first.path.join(".") || "body"}: ${first.message}` : "Invalid request";
    return { data: null, response: NextResponse.json({ error: msg }, { status: 400 }) };
  }
  return { data: result.data, response: null };
}
