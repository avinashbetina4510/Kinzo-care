import { describe, it, expect } from "vitest";
import { phoneSchema, publicBookingSchema, connectorUpdateSchema, contactSchema } from "./validation";

describe("phoneSchema", () => {
  it("accepts a plain 10-digit Indian mobile number", () => {
    expect(phoneSchema.safeParse("9876543210").success).toBe(true);
  });
  it("accepts +91 prefixed and space/dash formatted numbers", () => {
    expect(phoneSchema.safeParse("+91 98765-43210").success).toBe(true);
  });
  it("accepts a generic international number", () => {
    expect(phoneSchema.safeParse("+14155238886").success).toBe(true);
  });
  it("rejects a number that's too short", () => {
    expect(phoneSchema.safeParse("12345").success).toBe(false);
  });
  it("rejects letters", () => {
    expect(phoneSchema.safeParse("not-a-phone").success).toBe(false);
  });
});

describe("publicBookingSchema", () => {
  const valid = {
    patientName: "Raman Rao",
    patientPhone: "9876543210",
    familyPhone: "9876500000",
    hospital: "Apollo Hospital",
    date: "2026-08-01",
    time: "10:00 AM",
  };

  it("accepts a well-formed booking", () => {
    expect(publicBookingSchema.safeParse(valid).success).toBe(true);
  });

  it("requires familyPhone (mandatory per the emergency-alert design)", () => {
    const { familyPhone, ...withoutFamilyPhone } = valid;
    expect(publicBookingSchema.safeParse(withoutFamilyPhone).success).toBe(false);
  });

  it("rejects a patient name that's too short", () => {
    expect(publicBookingSchema.safeParse({ ...valid, patientName: "A" }).success).toBe(false);
  });
});

describe("connectorUpdateSchema (regression test for the missing-validation bug this fixed)", () => {
  it("accepts a partial update with just one field", () => {
    expect(connectorUpdateSchema.safeParse({ status: "OFF_DUTY" }).success).toBe(true);
  });

  it("normalizes a languages array to a comma-joined string", () => {
    const result = connectorUpdateSchema.safeParse({ languages: ["English", "Hindi", "Telugu"] });
    expect(result.success).toBe(true);
    if (result.success) expect(result.data.languages).toBe("English,Hindi,Telugu");
  });

  it("rejects an invalid phone number instead of silently accepting it", () => {
    // Previously the PUT route called req.json() with no schema at all.
    expect(connectorUpdateSchema.safeParse({ phone: "not-a-phone" }).success).toBe(false);
  });

  it("rejects an unknown status value", () => {
    expect(connectorUpdateSchema.safeParse({ status: "ON_BREAK" }).success).toBe(false);
  });
});

describe("contactSchema", () => {
  it("silently accepts an empty honeypot field", () => {
    expect(contactSchema.safeParse({ name: "Arun", message: "Hello there", website: "" }).success).toBe(true);
  });
  it("rejects a filled honeypot field (bot submission)", () => {
    expect(contactSchema.safeParse({ name: "Arun", message: "Hello there", website: "http://spam.example" }).success).toBe(false);
  });
});
