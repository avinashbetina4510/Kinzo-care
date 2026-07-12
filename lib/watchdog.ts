import { prisma } from "@/lib/db";
import { sendEmergencyAlert } from "@/lib/whatsapp";
import { log } from "@/lib/logger";

// ─── Live-location watchdog ───────────────────────────────────────────────────
// Runs once per server process (started from instrumentation.ts).
// Every 60 seconds it checks all IN_PROGRESS rides:
//
//   signal lost  = last location ping older than 4 minutes (12 missed pings)
//   on loss      → creates an OPEN Incident (reportedBy SYSTEM)
//                → WhatsApp alert to the company admin number and the family number
//   on recovery  → the tracking route clears the flag and logs SIGNAL_RESTORED,
//                  so a later second loss triggers a fresh alert.
//
// ponytail: this assumes exactly one process ever runs it. With >1 app
// replica, every replica runs its own copy of this loop against the same
// database, so each real signal-loss event gets alerted once per replica
// (duplicate WhatsApp messages to the family and admin, not a missed
// alert — the failure mode is noisy, not silent, but still wrong).
// Ceiling: safe up to a single-instance deployment, which is what
// DEPLOYMENT.md recommends today. Upgrade path: move this to a separate
// single-instance worker process (so the web app can scale independently),
// or take a DB-level lock (e.g. Postgres advisory lock) around each tick so
// only one replica's check actually executes.

const CHECK_EVERY_MS   = 60 * 1000;
const SIGNAL_LOST_MS   = 4 * 60 * 1000;
const GRACE_AFTER_MS   = 3 * 60 * 1000; // rides verified <3 min ago get time for the first ping

const globalKey = Symbol.for("kinzo.watchdog");
type G = { started?: boolean };

export function startWatchdog() {
  const g = globalThis as unknown as Record<symbol, G>;
  if (g[globalKey]?.started) return;
  g[globalKey] = { started: true };

  log.info("watchdog", "live-location watchdog started");
  setInterval(() => {
    tick().catch((e) => log.error("watchdog", "tick failed", e));
  }, CHECK_EVERY_MS);
}

async function tick() {
  const now = Date.now();

  const rides = await prisma.booking.findMany({
    where:  { status: "IN_PROGRESS", signalLostAt: null },
    select: {
      id: true, ref: true, patientName: true, hospital: true,
      familyPhone: true, lastPingAt: true, otpVerifiedAt: true,
      connector: { select: { name: true, phone: true } },
    },
  });

  for (const ride of rides) {
    // Reference point: last ping, or OTP verification for rides that never pinged
    const lastSignal = ride.lastPingAt?.getTime() ?? null;
    const verifiedAt = ride.otpVerifiedAt?.getTime() ?? null;

    let lost = false;
    if (lastSignal !== null) {
      lost = now - lastSignal > SIGNAL_LOST_MS;
    } else if (verifiedAt !== null) {
      // Ride started but no ping ever arrived — allow a short grace, then alert
      lost = now - verifiedAt > GRACE_AFTER_MS + SIGNAL_LOST_MS;
    }
    if (!lost) continue;

    const minutes = lastSignal ? Math.round((now - lastSignal) / 60000) : null;
    const detail = minutes
      ? `Live location signal lost for ${minutes} minutes`
      : "Live location was never received after the ride started";

    try {
      await prisma.$transaction([
        prisma.booking.update({
          where: { id: ride.id },
          data:  { signalLostAt: new Date() },
        }),
        prisma.incident.create({
          data: {
            bookingId:  ride.id,
            reportedBy: "SYSTEM",
            type:       "EMERGENCY",
            notes:      `${detail}. Connector: ${ride.connector?.name ?? "unassigned"}. Call the connector and the family immediately.`,
          },
        }),
        prisma.activity.create({
          data: {
            action:   "EMERGENCY_SIGNAL_LOST",
            entity:   "Booking",
            entityId: ride.id,
            details:  `[${ride.ref}] ${detail}`,
          },
        }),
      ]);

      const adminPhone = process.env.ADMIN_ALERT_PHONE;
      const alertMsg =
        `🚨 KinZo Care ALERT\n\nBooking ${ride.ref} — ${ride.patientName} @ ${ride.hospital}\n\n${detail}.` +
        `\nConnector: ${ride.connector?.name ?? "unassigned"}${ride.connector?.phone ? ` (${ride.connector.phone})` : ""}` +
        `\n\nPlease call and confirm everyone is safe.`;

      if (adminPhone) {
        sendEmergencyAlert(adminPhone, alertMsg)
          .catch((e) => log.error("watchdog", "admin alert failed", e, { ref: ride.ref }));
      }
      if (ride.familyPhone) {
        sendEmergencyAlert(
          ride.familyPhone,
          `Hi, this is KinZo Care.\n\nWe temporarily lost the live location signal for ${ride.patientName}'s visit (${ride.ref}).` +
          ` Our team has been alerted and is checking right now.\n\nIf you need us: +91 94920 62113`
        ).catch((e) => log.error("watchdog", "family alert failed", e, { ref: ride.ref }));
      }

      log.warn("watchdog", "signal lost — emergency raised", { ref: ride.ref, minutes });
    } catch (e) {
      log.error("watchdog", "failed to raise signal-loss emergency", e, { ref: ride.ref });
    }
  }
}
