import { test, expect } from "@playwright/test";

// Requires ADMIN_PASSWORD to be set in the environment the test runs
// against (see .env.local) — same convention as admin.spec.ts.
const ADMIN_PASSWORD = process.env.E2E_ADMIN_PASSWORD ?? process.env.ADMIN_PASSWORD;

test.skip(!ADMIN_PASSWORD, "Set E2E_ADMIN_PASSWORD or ADMIN_PASSWORD to run this test");

// Walks the entire connector journey end to end at the API level, the exact
// sequence that previously needed manual curl/browser testing to verify:
// admin confirms a booking (which generates the OTP and secret tokens),
// the connector verifies the OTP, sends live GPS pings, logs every
// checkpoint through to completion, and the connector's link is revoked
// the moment the ride finishes. Runs against real API routes, not mocks,
// so a regression anywhere in this chain fails this test.
test("connector journey: confirm, verify OTP, track, complete, feedback", async ({ request }) => {
  const login = await request.post("/api/admin/session", { data: { password: ADMIN_PASSWORD } });
  expect(login.ok()).toBeTruthy();

  const connectorsRes = await request.get("/api/connectors");
  expect(connectorsRes.ok()).toBeTruthy();
  const connectors = await connectorsRes.json();
  expect(connectors.length).toBeGreaterThan(0);
  const connectorId = connectors[0].id;

  const created = await request.post("/api/bookings", {
    data: {
      patientName: "E2E Test Patient",
      patientPhone: "9876543299",
      familyPhone: "9876500099",
      hospital: "Test Hospital",
      date: new Date(Date.now() + 86_400_000).toISOString(),
      time: "10:00 AM",
    },
  });
  expect(created.ok()).toBeTruthy();
  const booking = await created.json();

  // CONFIRMED generates the OTP, connectorToken, and familyToken (see
  // app/api/bookings/[id]/route.ts) — this is the step that previously
  // silently failed to produce a working link if familyPhone was missing.
  const confirmed = await request.put(`/api/bookings/${booking.id}`, {
    data: { status: "CONFIRMED", connectorId },
  });
  expect(confirmed.ok()).toBeTruthy();
  const confirmedBooking = await confirmed.json();
  expect(confirmedBooking.otp).toBeTruthy();
  expect(confirmedBooking.connectorToken).toBeTruthy();
  expect(confirmedBooking.familyToken).toBeTruthy();

  const token = confirmedBooking.connectorToken as string;

  // Wrong OTP is rejected before the correct one is tried
  const wrongOtp = await request.post("/api/verify-otp", { data: { token, otp: "000000" } });
  expect(wrongOtp.status()).toBe(401);

  const verify = await request.post("/api/verify-otp", { data: { token, otp: confirmedBooking.otp } });
  expect(verify.ok()).toBeTruthy();

  // A checkpoint cannot be logged without a live GPS signal in the last 5 minutes
  const checkpointBeforePing = await request.post("/api/checkpoints", { data: { token, type: "PICKED_UP" } });
  expect(checkpointBeforePing.status()).toBe(428);

  const ping = await request.post("/api/tracking", { data: { token, lat: 17.385, lng: 78.4867, accuracy: 20 } });
  expect(ping.ok()).toBeTruthy();

  const checkpointTypes = [
    "PICKED_UP", "EN_ROUTE_HOSPITAL", "ARRIVED_HOSPITAL",
    "VISIT_STARTED", "VISIT_ENDED", "HEADING_HOME", "PATIENT_HOME",
  ];
  for (const type of checkpointTypes) {
    const cp = await request.post("/api/checkpoints", { data: { token, type } });
    expect(cp.ok(), `checkpoint ${type} should succeed`).toBeTruthy();
  }

  // PATIENT_HOME completes the booking and revokes the connector's link —
  // any further use of the same token must fail
  const pingAfterCompletion = await request.post("/api/tracking", { data: { token, lat: 17.385, lng: 78.4867 } });
  expect(pingAfterCompletion.status()).toBe(401);

  // The family link stays valid and now shows the completed visit
  const familyToken = confirmedBooking.familyToken as string;
  const familyRes = await request.get(`/api/booking-by-family-token?token=${familyToken}`);
  expect(familyRes.ok()).toBeTruthy();
  const familyBooking = await familyRes.json();
  expect(familyBooking.status).toBe("COMPLETED");

  const feedback = await request.post("/api/feedback", {
    data: { token: familyToken, rating: 5, comment: "Great service, on time and caring." },
  });
  expect(feedback.ok()).toBeTruthy();

  // Feedback can only be submitted once per booking
  const secondFeedback = await request.post("/api/feedback", {
    data: { token: familyToken, rating: 4 },
  });
  expect(secondFeedback.status()).toBe(409);
});
