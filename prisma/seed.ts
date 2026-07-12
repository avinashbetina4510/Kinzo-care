import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

async function main() {
  // Connectors
  const c1 = await prisma.connector.upsert({
    where: { id: "seed-c1" },
    update: {},
    create: {
      id: "seed-c1",
      name: "Priya Sharma",
      phone: "+91 98765 43210",
      languages: "English,Telugu,Hindi",
      city: "Hyderabad",
      location: "Banjara Hills, Hyderabad",
      status: "AVAILABLE",
    },
  });

  const c2 = await prisma.connector.upsert({
    where: { id: "seed-c2" },
    update: {},
    create: {
      id: "seed-c2",
      name: "Rekha Nair",
      phone: "+91 87654 32109",
      languages: "English,Malayalam,Tamil",
      city: "Hyderabad",
      location: "Jubilee Hills, Hyderabad",
      status: "ON_VISIT",
    },
  });

  const c3 = await prisma.connector.upsert({
    where: { id: "seed-c3" },
    update: {},
    create: {
      id: "seed-c3",
      name: "Sunita Reddy",
      phone: "+91 76543 21098",
      languages: "Telugu,Kannada",
      city: "Hyderabad",
      location: "Secunderabad, Hyderabad",
      status: "AVAILABLE",
    },
  });

  // Bookings
  const today = new Date();
  const tomorrow = new Date(today);
  tomorrow.setDate(tomorrow.getDate() + 1);
  const yesterday = new Date(today);
  yesterday.setDate(yesterday.getDate() - 1);
  const lastWeek = new Date(today);
  lastWeek.setDate(lastWeek.getDate() - 5);

  await prisma.booking.upsert({
    where: { id: "seed-b1" },
    update: {},
    create: {
      id: "seed-b1",
      ref: "KZ-2025-001",
      patientName: "Raman Rao",
      patientPhone: "+91 90001 00001",
      hospital: "Apollo Hospital, Jubilee Hills",
      location: "Madhapur, Hyderabad",
      date: today,
      time: "10:00 AM",
      status: "CONFIRMED",
      connectorId: c1.id,
      notes: "Cardiology follow-up. Patient uses walker.",
      source: "whatsapp",
    },
  });

  await prisma.booking.upsert({
    where: { id: "seed-b2" },
    update: {},
    create: {
      id: "seed-b2",
      ref: "KZ-2025-002",
      patientName: "Lakshmi Devi",
      patientPhone: "+91 90001 00002",
      hospital: "KIMS Hospital, Secunderabad",
      location: "Secunderabad, Hyderabad",
      date: today,
      time: "2:30 PM",
      status: "IN_PROGRESS",
      connectorId: c2.id,
      notes: "Diabetology. Fasting required before visit.",
      source: "phone",
    },
  });

  await prisma.booking.upsert({
    where: { id: "seed-b3" },
    update: {},
    create: {
      id: "seed-b3",
      ref: "KZ-2025-003",
      patientName: "Venkat Subramaniam",
      patientPhone: "+91 90001 00003",
      hospital: "Yashoda Hospital, Somajiguda",
      location: "Somajiguda, Hyderabad",
      date: tomorrow,
      time: "9:00 AM",
      status: "PENDING",
      connectorId: null,
      notes: "Orthopaedic consultation.",
      source: "website",
    },
  });

  await prisma.booking.upsert({
    where: { id: "seed-b4" },
    update: {},
    create: {
      id: "seed-b4",
      ref: "KZ-2025-004",
      patientName: "Savitri Bai",
      patientPhone: "+91 90001 00004",
      hospital: "NIMS, Punjagutta",
      location: "Punjagutta, Hyderabad",
      date: yesterday,
      time: "11:00 AM",
      status: "COMPLETED",
      connectorId: c3.id,
      notes: "Post-surgery follow-up.",
      source: "whatsapp",
    },
  });

  await prisma.booking.upsert({
    where: { id: "seed-b5" },
    update: {},
    create: {
      id: "seed-b5",
      ref: "KZ-2025-005",
      patientName: "Krishnamurthy P",
      patientPhone: "+91 90001 00005",
      hospital: "Care Hospital, Banjara Hills",
      location: "Banjara Hills, Hyderabad",
      date: lastWeek,
      time: "3:00 PM",
      status: "COMPLETED",
      connectorId: c1.id,
      notes: "Oncology check-up.",
      source: "phone",
    },
  });

  // Contact
  await prisma.contact.upsert({
    where: { id: "seed-ct1" },
    update: {},
    create: {
      id: "seed-ct1",
      name: "Arun Kumar",
      phone: "+91 98800 11223",
      email: "arun.kumar@gmail.com",
      message:
        "My father needs a connector for a cardiology appointment next week. He lives alone in Hyderabad and I am in Dubai. Please call me.",
      location: "Banjara Hills, Hyderabad",
      source: "website",
    },
  });

  // Activity
  const activities = [
    { id: "seed-a1", action: "BOOKING_CREATED", entity: "Booking", entityId: "seed-b1", details: "Booking KZ-2025-001 created via WhatsApp" },
    { id: "seed-a2", action: "BOOKING_CONFIRMED", entity: "Booking", entityId: "seed-b1", details: "Confirmed & assigned to Priya Sharma" },
    { id: "seed-a3", action: "CONNECTOR_ASSIGNED", entity: "Booking", entityId: "seed-b2", details: "Rekha Nair assigned to KZ-2025-002" },
    { id: "seed-a4", action: "BOOKING_COMPLETED", entity: "Booking", entityId: "seed-b4", details: "KZ-2025-004 completed successfully" },
    { id: "seed-a5", action: "CONTACT_RECEIVED", entity: "Contact", entityId: "seed-ct1", details: "New enquiry from Arun Kumar (Dubai NRI)" },
  ];
  for (const a of activities) {
    await prisma.activity.upsert({ where: { id: a.id }, update: {}, create: a });
  }

  console.log("Seeded: 3 connectors, 5 bookings, 1 contact, 5 activity entries");
}

main()
  .catch(console.error)
  .finally(() => prisma.$disconnect());
