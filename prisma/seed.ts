import { PrismaClient, Prisma } from "@prisma/client";
import { generateToken, generateOtp } from "../lib/tokens";

const prisma = new PrismaClient();

// Real tokens, not placeholders — mirrors exactly what app/api/bookings/[id]/route.ts
// generates when a booking is confirmed, so every seeded booking's tracking
// link, OTP, and family link work immediately, with no manual admin step
// needed to walk a demo booking through the real confirm flow first.
const otpB1 = generateOtp();
const connectorTokenB1 = generateToken();
const familyTokenB1 = generateToken();

const connectorTokenB2 = generateToken();
const familyTokenB2 = generateToken();

const familyTokenB4 = generateToken();
const familyTokenB5 = generateToken();

async function main() {
  // Connectors
  const connectors: Prisma.ConnectorCreateInput[] = [
    {
      id: "seed-c1",
      name: "Priya Sharma",
      phone: "+91 98765 43210",
      languages: "English,Telugu,Hindi",
      city: "Hyderabad",
      location: "Banjara Hills, Hyderabad",
      status: "AVAILABLE",
    },
    {
      id: "seed-c2",
      name: "Rekha Nair",
      phone: "+91 87654 32109",
      languages: "English,Malayalam,Tamil",
      city: "Hyderabad",
      location: "Jubilee Hills, Hyderabad",
      status: "ON_VISIT",
    },
    {
      id: "seed-c3",
      name: "Sunita Reddy",
      phone: "+91 76543 21098",
      languages: "Telugu,Kannada",
      city: "Hyderabad",
      location: "Secunderabad, Hyderabad",
      status: "AVAILABLE",
    },
  ];
  for (const c of connectors) {
    // update: existing fields kept in sync with this script on every re-run,
    // rather than freezing at whatever was inserted on the very first seed.
    await prisma.connector.upsert({ where: { id: c.id! }, update: c, create: c });
  }
  const [c1, c2, c3] = connectors;

  // Bookings
  const today = new Date();
  const tomorrow = new Date(today);
  tomorrow.setDate(tomorrow.getDate() + 1);
  const yesterday = new Date(today);
  yesterday.setDate(yesterday.getDate() - 1);
  const lastWeek = new Date(today);
  lastWeek.setDate(lastWeek.getDate() - 5);

  const bookings: Prisma.BookingCreateInput[] = [
    {
      id: "seed-b1",
      ref: "KZ-2025-001",
      patientName: "Raman Rao",
      patientPhone: "+91 90001 00001",
      familyPhone: "+91 90002 00001",
      hospital: "Apollo Hospital, Jubilee Hills",
      location: "Madhapur, Hyderabad",
      date: today,
      time: "10:00 AM",
      status: "CONFIRMED",
      connector: { connect: { id: c1.id! } },
      notes: "Cardiology follow-up. Patient uses walker.",
      source: "whatsapp",
      otp: otpB1,
      connectorToken: connectorTokenB1,
      familyToken: familyTokenB1,
    },
    {
      id: "seed-b2",
      ref: "KZ-2025-002",
      patientName: "Lakshmi Devi",
      patientPhone: "+91 90001 00002",
      familyPhone: "+91 90002 00002",
      hospital: "KIMS Hospital, Secunderabad",
      location: "Secunderabad, Hyderabad",
      date: today,
      time: "2:30 PM",
      status: "IN_PROGRESS",
      connector: { connect: { id: c2.id! } },
      notes: "Diabetology. Fasting required before visit.",
      source: "phone",
      connectorToken: connectorTokenB2,
      familyToken: familyTokenB2,
      otpVerifiedAt: today,
      lastPingAt: today,
    },
    {
      id: "seed-b3",
      ref: "KZ-2025-003",
      patientName: "Venkat Subramaniam",
      patientPhone: "+91 90001 00003",
      familyPhone: "+91 90002 00003",
      hospital: "Yashoda Hospital, Somajiguda",
      location: "Somajiguda, Hyderabad",
      date: tomorrow,
      time: "9:00 AM",
      status: "PENDING",
      notes: "Orthopaedic consultation.",
      source: "website",
    },
    {
      id: "seed-b4",
      ref: "KZ-2025-004",
      patientName: "Savitri Bai",
      patientPhone: "+91 90001 00004",
      familyPhone: "+91 90002 00004",
      hospital: "NIMS, Punjagutta",
      location: "Punjagutta, Hyderabad",
      date: yesterday,
      time: "11:00 AM",
      status: "COMPLETED",
      connector: { connect: { id: c3.id! } },
      notes: "Post-surgery follow-up.",
      source: "whatsapp",
      // Recently completed — family link is within its 48h window, so the
      // feedback form still works when opened from this seeded booking.
      familyToken: familyTokenB4,
      otpVerifiedAt: yesterday,
      completedAt: yesterday,
    },
    {
      id: "seed-b5",
      ref: "KZ-2025-005",
      patientName: "Krishnamurthy P",
      patientPhone: "+91 90001 00005",
      familyPhone: "+91 90002 00005",
      hospital: "Care Hospital, Banjara Hills",
      location: "Banjara Hills, Hyderabad",
      date: lastWeek,
      time: "3:00 PM",
      status: "COMPLETED",
      connector: { connect: { id: c1.id! } },
      notes: "Oncology check-up.",
      source: "phone",
      // Completed 5 days ago — deliberately outside the 48h family-link
      // window, so this booking demonstrates the "link expired" state.
      familyToken: familyTokenB5,
      otpVerifiedAt: lastWeek,
      completedAt: lastWeek,
    },
  ];
  for (const b of bookings) {
    await prisma.booking.upsert({ where: { id: b.id! }, update: b, create: b });
  }

  // Contact
  const contact: Prisma.ContactCreateInput = {
    id: "seed-ct1",
    name: "Arun Kumar",
    phone: "+91 98800 11223",
    email: "arun.kumar@gmail.com",
    message:
      "My father needs a connector for a cardiology appointment next week. He lives alone in Hyderabad and I am in Dubai. Please call me.",
    location: "Banjara Hills, Hyderabad",
    source: "website",
  };
  await prisma.contact.upsert({ where: { id: contact.id! }, update: contact, create: contact });

  // Activity
  const activities = [
    { id: "seed-a1", action: "BOOKING_CREATED", entity: "Booking", entityId: "seed-b1", details: "Booking KZ-2025-001 created via WhatsApp" },
    { id: "seed-a2", action: "BOOKING_CONFIRMED", entity: "Booking", entityId: "seed-b1", details: "Confirmed & assigned to Priya Sharma" },
    { id: "seed-a3", action: "CONNECTOR_ASSIGNED", entity: "Booking", entityId: "seed-b2", details: "Rekha Nair assigned to KZ-2025-002" },
    { id: "seed-a4", action: "BOOKING_COMPLETED", entity: "Booking", entityId: "seed-b4", details: "KZ-2025-004 completed successfully" },
    { id: "seed-a5", action: "CONTACT_RECEIVED", entity: "Contact", entityId: "seed-ct1", details: "New enquiry from Arun Kumar (Dubai NRI)" },
  ];
  for (const a of activities) {
    await prisma.activity.upsert({ where: { id: a.id }, update: a, create: a });
  }

  const base = process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000";
  console.log("Seeded: 3 connectors, 5 bookings, 1 contact, 5 activity entries");
  console.log("");
  console.log("Working demo links (real tokens, ready to open immediately):");
  console.log(`  KZ-2025-001 connector link (OTP ${otpB1}): ${base}/track/KZ-2025-001?verify=${connectorTokenB1}`);
  console.log(`  KZ-2025-002 family tracking (visit in progress): ${base}/family/${familyTokenB2}`);
  console.log(`  KZ-2025-004 family feedback (recently completed): ${base}/family/${familyTokenB4}`);
  console.log(`  KZ-2025-005 family link (expired, completed 5 days ago): ${base}/family/${familyTokenB5}`);
}

main()
  .catch(console.error)
  .finally(() => prisma.$disconnect());
