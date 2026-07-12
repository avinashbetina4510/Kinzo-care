# KinZo Care — Upgrade Notes

## What changed

**Security**
- Every API route now requires the admin session by default. A new `middleware.ts` blocks all `/api/*` calls except a short public allowlist (booking form, contact form, connector token flows, family token flows). Before this, booking exports, contact lists, connector CRUD, and KPIs were open to anyone.
- Admin login is rate limited: 5 attempts per 15 minutes per IP.
- All public endpoints are rate limited (booking form 5/hour, contact 5/hour, OTP attempts 20/15min, incident reports 10/hour per IP).
- Contact form has a hidden honeypot field that silently drops bot submissions.
- All inputs are validated with zod (phone numbers, dates, lengths, enums).

**Verification redesign**
- OTP verification is now keyed on the connector's secret link token, never the public booking ref. Outsiders cannot guess KZ-2026-001, KZ-2026-002... and lock bookings out anymore.
- OTP is 6 digits, generated with crypto randomness, compared timing-safe.
- Lockout after 5 wrong attempts (15 min) still applies, but only the link holder can trigger it.
- Family tracking links expire 48 hours after visit completion (HTTP 410 with a friendly "link expired" screen).

**New features**
- `/book` — public website booking page. Creates a PENDING booking with source "website"; shows the ref and a WhatsApp shortcut. Navbar "Book" buttons now point here.
- Family feedback — after completion, the family link shows a 5-star rating and comment form (once per booking, within the 48h window).
- Incident reporting — connectors can flag emergencies with GPS from the visit page, families can report problems from their link, admin can flag from the Emergency tab. All land in one Incident table.
- Admin panel — new Feedback tab (average rating, totals, review list), Emergency tab now shows real incidents with Acknowledge and Resolve buttons, dashboard shows a red alert banner when incidents are open, activity feed has color-coded icons, and confirmed bookings get a "Resend OTP + links via WhatsApp" button.
- `sitemap.xml` and `robots.txt` (admin, api, track, and family paths excluded from indexing).

**Infrastructure**
- Database moved from SQLite to PostgreSQL 16 in docker-compose, with a named volume (`kinzo-pgdata`) so data survives rebuilds. Postgres is bound to 127.0.0.1 only.
- Entrypoint applies versioned migrations (`prisma migrate deploy`) when present.
- Structured JSON error logging in all routes (`docker compose logs -f app`).

## Phase 2 additions

**Customer accounts (Google sign-in, guest booking preserved)**
- /account — sign in with Google, see booking history, stats, and a sign-out. Guests can still book with no account; the /book page shows both paths.
- Bookings made while signed in are linked to the account automatically.
- DPDP-aware by design: the account page shows only bookings created under that account. Guest bookings with the same phone are not auto-exposed without phone verification (can be added later with an OTP claim flow).
- Setup: create Google OAuth credentials (instructions inside .env.example) and set GOOGLE_CLIENT_ID, GOOGLE_CLIENT_SECRET, NEXTAUTH_SECRET, NEXTAUTH_URL.

**Customer 360 in admin**
- Click any patient phone in Bookings, or phone/email in Contacts, to open the customer view: Google account (if any), booking history, ratings, incidents, and enquiries. Shows only first-party data KinZo Care collected.

**Location-enforced rides + automatic emergencies**
- New flow on the connector page: Verify OTP → Enable Live Location → Ride. The ride cannot start or progress without GPS: the server rejects checkpoints (HTTP 428) unless a location ping arrived in the last 5 minutes.
- A server watchdog checks every ride each minute. If the signal is silent for 4 minutes, it automatically creates an OPEN emergency incident and sends WhatsApp alerts to ADMIN_ALERT_PHONE and the family number. When the signal returns, the flag clears, so a second loss re-alerts.
- Family phone is now mandatory: the website form requires it, and the admin cannot set a booking to CONFIRMED without it.
- Fixed a production bug: the global Permissions-Policy header was blocking browser geolocation entirely; it now allows it for the site itself.

**Feedback flow**
- The moment the connector logs "Patient safely home", the booking completes and both the patient and the family number receive a WhatsApp with the family link, which now opens directly on the rating form. Feedback lands in the admin Feedback tab.

**Page redesigns**
- Connector page: navy header with stepper (Verify OTP, Live Location, Ride), live signal card with coordinates and update age, reconnecting and access-lost states, progress bar, numbered checkpoint list with confirmation sheets, fixed emergency button, OTP paste support.
- Family page: live header with pulse badge and progress bar, tap-to-open Maps location card, verified connector card, vertical timeline with a "happening now" marker, feedback-first completion screen, report-a-problem, emergency call, 48h expiry screen.

## One-time setup

```bash
# 1. Fill in secrets (never commit this file)
cp .env.example .env.local
# set POSTGRES_PASSWORD, ADMIN_PASSWORD, SESSION_SECRET (openssl rand -hex 32),
# NEXT_PUBLIC_APP_URL, and Twilio credentials

# 2. Install the new dependency
npm install

# 3. Start Postgres and create the first migration
docker compose up -d db
npx prisma migrate dev --name init

# 4. Build and run everything
docker compose up -d --build
```

The old SQLite migrations were removed (they are not valid for Postgres). Step 3 creates a fresh `prisma/migrations/` folder — commit it, and every future deploy applies it automatically through the entrypoint.

## Important reminders

- Rotate the Twilio Account SID and Auth Token. The old values were inside the project zip, so treat them as exposed. Rotate in the Twilio console, then update `.env.local`.
- If you had test data in SQLite you want to keep, tell me and I will give you a small copy script. For a launch reset, nothing else is needed.
- Local dev without Docker for the app still works: `docker compose up -d db` then `npm run dev`.
