# KinZo Care: Technical Documentation

Prepared for handoff to a technical professional. This document describes the system in full: what it does, how it is built, how data flows through it, and how each stakeholder (customer, company, connector) experiences it.

---

## 1. What the platform does

KinZo Care is a booking to completion platform for a patient escort service. A family books a hospital visit escort, the company assigns a connector (the escort/staff member), the connector verifies their identity with the patient using an OTP, live GPS tracking runs for the duration of the visit with automatic emergency detection, and the family can watch the visit live and leave feedback afterward.

---

## 2. Languages and core technologies, and why each one was chosen

| Item | Choice | What it does here |
|---|---|---|
| Programming language | TypeScript | Used across the entire codebase, both frontend and backend, in strict mode |
| Web framework | Next.js 14 (App Router) | Handles routing, server rendering, and API routes in a single project |
| UI library | React 18 | Component model for all pages |
| Styling | Tailwind CSS 3 | Utility class based styling, design tokens defined as CSS custom properties |
| Animation | Framer Motion 11 | Page transitions and micro interactions, disabled automatically when the browser requests reduced motion |
| Database | PostgreSQL 16 | Relational database, runs in a Docker container |
| ORM / database access layer | Prisma 5 | Type safe query builder and schema migration tool |
| Authentication (customer accounts) | NextAuth 4 with Google OAuth provider | Optional sign in for customers, guest booking works without it |
| Authentication (admin/staff) | Custom implementation, HMAC signed session cookie | Not a multi user system, one shared password for the operations team |
| Input validation | Zod 3 | Every API request body is validated against a schema before use |
| Messaging | Twilio WhatsApp Business API | Sends OTPs, tracking links, and emergency alerts |
| Icons | Lucide React | Icon set used across the UI |
| Testing (unit) | Vitest 4 | Tests business logic in the `lib/` folder |
| Testing (end to end) | Playwright | Simulates a real browser to test booking and login flows |
| Containerization | Docker, multi stage build | Same container image is used in development and production |
| Container orchestration (local) | Docker Compose | Runs the app and database together |
| CI | GitHub Actions | Runs linting, type checks, tests, and a build on every push |

The reasoning behind each choice:

**TypeScript, over plain JavaScript.** The system moves money adjacent, safety relevant data: patient names, phone numbers, live GPS coordinates, OTPs. A typo in a field name or a wrong assumption about whether a value can be missing is exactly the kind of mistake that causes a silent bug in a booking or a tracking link. TypeScript catches that class of mistake before the code ever runs, at compile time, across both the server and the browser code, using one language instead of two.

**Next.js, over a separate frontend and backend.** The application needs a public marketing site, a booking form, an admin dashboard, and a JSON API, all sharing the same data models and the same validation rules. Next.js allows the page code and the API route code to live in one project, share the same TypeScript types end to end, and deploy as one single unit. This removes an entire category of problem that shows up when a separate frontend and backend drift out of sync with each other, and it means there is only one codebase, one build, and one deployment to reason about, not two.

**React, as the UI library.** It is the library Next.js is built on top of, so this was not an independent choice, it comes bundled with the framework decision above.

**Tailwind CSS, over hand written CSS files or a component library like Material UI or Bootstrap.** The brand has a specific, small set of colors and a distinct look (defined once as CSS variables and reused everywhere). Tailwind lets that design system be expressed directly in the markup without maintaining a growing pile of separate stylesheet files, and it avoids pulling in a full pre built component library whose default look would need to be overridden anyway to match the brand.

**Framer Motion, for animation.** Chosen because it integrates directly with React components (no separate animation timeline library or DOM manipulation code needed) and because it has built in support for respecting a user's operating system level "reduce motion" accessibility preference, which the platform honors.

**PostgreSQL, over a NoSQL database like MongoDB, or a simpler file based database like SQLite.** The data here is genuinely relational: a booking belongs to a connector, has many location pings, many checkpoints, many incidents, and optionally belongs to a signed in user. Postgres enforces these relationships and their constraints (for example, a token must be unique across every booking, a status must be one of a fixed set of values) at the database level, not only in application code, which is a stronger guarantee. SQLite (the database the project used before this upgrade) was outgrown because it does not handle concurrent writes from multiple simultaneous visits well, which this platform now needs.

**Prisma, over writing raw SQL queries or using a lower level query builder.** Prisma generates TypeScript types directly from the database schema, so a query for a Booking is type checked against the real column names and types, and a renamed or removed column becomes an immediate compile error everywhere it was used, instead of a runtime failure discovered later. It also manages schema migrations as version controlled files, so the database structure has the same change history and review process as the rest of the code, rather than being edited by hand on a live server.

**NextAuth with Google sign in, over building a custom email and password system for customers.** Building and correctly securing a password based login system (password hashing, reset flows, email verification, breach monitoring) is a significant amount of security sensitive work for a feature that is optional in the first place (guest booking works without an account). Google sign in outsources all of that to Google, gives customers a login method most already have and trust, and NextAuth is the standard, well maintained library for wiring OAuth providers into a Next.js application specifically, so it was the natural fit rather than a general purpose auth library built for a different framework.

**A custom HMAC session for the admin panel, over NextAuth or a full user account system.** The admin panel is used by one operations team sharing one password, not by many individually registered staff accounts needing individual permissions. A full authentication system would be solving a problem (many distinct user identities) that does not exist here. A signed, HttpOnly session cookie is the minimum mechanism that correctly proves "this request came from someone who knows the password," and nothing more than that was needed.

**Zod, for input validation.** Every value coming from outside the server (a form submission, an API call from the connector's phone) is untrusted until checked. Zod lets a validation rule be written once as a schema and reused both to check the data and to get an accurate TypeScript type for it afterward, instead of writing the check and the type separately and risking them drifting apart.

**Vitest and Playwright, for testing.** Vitest was chosen for logic level unit tests because it is fast and integrates directly with the same TypeScript and build tooling already used by the rest of the project. Playwright was chosen for end to end tests because it can drive an actual browser through a real user flow (filling in a booking form, logging into the admin panel), which is the only reliable way to catch a class of bug that unit tests cannot see, such as a security header silently blocking a page from working correctly.

**Docker and Docker Compose.** The application depends on a specific database (Postgres) and specific system libraries. Docker packages the application and guarantees it runs identically on a developer's machine, in the automated test pipeline, and on the eventual production server, removing "it works on my machine" as a category of problem. Docker Compose is used locally purely to start the application and its database together with one command.

**GitHub Actions, for CI.** Chosen because the project's source code is hosted on GitHub, so GitHub Actions runs directly against the same repository with no separate service to configure or pay for, and it is the standard choice for a project already living on GitHub.

---

## 3. Development and operational tools

| Tool | Purpose | Why this one |
|---|---|---|
| npm | Package manager, dependency installation, and script runner | Ships with Node.js by default, and is what the `package.json` file (the standard manifest for a Node.js project) is written for |
| ESLint (eslint-config-next) | Code linting, catches likely mistakes and enforces consistent style | The `eslint-config-next` ruleset is maintained by the Next.js team specifically for Next.js projects, so it flags framework specific mistakes that a generic linter would miss |
| TypeScript compiler (`tsc --noEmit`) | Type checking without producing output files, used as a CI gate | This is simply the official TypeScript compiler run in "check only" mode, there is no alternative tool for this, it is the source of truth for whether the types are correct |
| Prisma CLI | Generates the database client, creates and applies migrations, and can open Prisma Studio | Comes directly from the Prisma project chosen above, it is the only tool that manages Prisma's migration files correctly |
| Prisma Studio | Local, browser based tool for viewing and editing database rows directly, launched with `npx prisma studio` | Included free with Prisma, avoids needing a separate paid database GUI just to look at the data during development |
| Docker Desktop | Runs the Postgres container and, in production style testing, the full application container | The standard way to run Docker containers on a developer's own laptop |
| Git | Version control | Industry standard, and what GitHub (used to host this project) is built on |
| GitHub Actions | Continuous integration | See the reasoning in the section above |

---

## 4. Third party services, APIs, and connectors: what is used, how it connects, and why

This section covers every external service the application talks to. There are exactly two, and the reasoning for each is below. Nothing else is integrated: there is no payment gateway, no SMS provider separate from WhatsApp, no email service, and no mapping or geocoding API. Live location is read directly from the connector's device browser using the standard Geolocation API built into every modern browser, and stored as raw latitude and longitude numbers, no external mapping service is called to do this.

### 4.1 Twilio WhatsApp Business API

**What it is used for.** Sending four categories of message: the OTP sent to the customer once a booking is confirmed, the visit link sent to the assigned connector, the live tracking link sent to the patient and family once a visit starts, and automatic emergency alerts if the live location signal is lost during a visit.

**How the connection works, technically.** The application makes a direct, server side HTTP request to Twilio's API for every message, there is no persistent connection or webhook listener involved for sending.

- Endpoint called: `POST https://api.twilio.com/2010-04-01/Accounts/{AccountSid}/Messages.json`
- Authentication: HTTP Basic Auth, using the Twilio Account SID as the username and the Twilio Auth Token as the password, base64 encoded in the request's Authorization header, exactly as Twilio's API requires
- Request format: a standard URL encoded form body with three fields, `From` (the company's approved WhatsApp sending number), `To` (the recipient), and `Body` (the message text), both `From` and `To` formatted as `whatsapp:+<countrycode><number>` per Twilio's required format
- Configuration required: `TWILIO_ACCOUNT_SID`, `TWILIO_AUTH_TOKEN`, `TWILIO_WHATSAPP_FROM`, all read from environment variables, never hard coded
- Fallback behavior: if these credentials are not configured, the system does not fail or crash. It logs the message content to the server console instead, so the platform is fully usable in development without ever needing a real Twilio account, and separately, the admin panel always displays the OTP and both links directly on screen regardless of whether WhatsApp sending succeeded, so staff can always relay them to a customer by another means (a phone call, for example) if a message fails to send

**Why WhatsApp specifically, and why Twilio specifically.** WhatsApp is the everyday messaging app the target customers and connectors already have installed and check constantly, which matters for time sensitive messages like an OTP or a live emergency alert, a plain SMS or an email is far more likely to be missed or delayed. Twilio was chosen as the provider because it is one of the small number of providers officially authorized by WhatsApp to send Business API messages, it has clear, stable, well documented API behavior, and it bills per message with no long term contract, which suits a platform at this stage rather than committing to a larger enterprise messaging platform upfront.

### 4.2 Google OAuth 2.0, via NextAuth

**What it is used for.** Exclusively the optional "sign in to see your booking history" feature on the public customer facing website. It is not used anywhere in the admin panel or the connector's flow, both of those use the separate token based systems described elsewhere in this document.

**How the connection works, technically.** This is a standard OAuth 2.0 authorization code flow, handled by the NextAuth library rather than by custom code.

- Provider: Google, configured through NextAuth's built in Google provider module
- Credentials required: `GOOGLE_CLIENT_ID` and `GOOGLE_CLIENT_SECRET`, both created in the Google Cloud Console under OAuth 2.0 credentials for a Web application type
- Redirect URI that must be registered in the Google Cloud Console: `<your domain>/api/auth/callback/google`, this is the address Google sends the user back to after they approve sign in
- Session strategy: database backed sessions, meaning the session record itself is written to the `Session` table in Postgres (not just encoded inside a browser cookie), which allows a session to be revoked server side if ever needed
- Data received from Google on sign in: the user's name, email address, and profile photo, nothing more is requested
- What happens after sign in: any booking made while signed in is automatically linked to that account through the `userId` field on the Booking record, which is what powers the account page's booking history

**Why Google specifically, and why not build a custom login.** Almost every customer already has a Google account, so this removes the friction of creating and remembering yet another password for a service they may use only occasionally. Building a first party username and password system correctly (secure password storage, reset by email, protection against credential stuffing, and so on) is a substantial amount of security sensitive work to build and to keep secure over time, for a feature that is explicitly optional in this platform, since guest booking with no account at all is fully supported and is in fact the default path shown on the booking page. Google was chosen over other social login providers (Facebook, Apple, and so on) because it has the broadest existing adoption among the platform's target users and the most straightforward integration through NextAuth's existing, well tested provider module, so no separate provider specific code had to be written or maintained.

---

## 5. System architecture

The whole application, both the customer facing website and the JSON API, is one Next.js project. There is no separate backend server or separate frontend repository.

Every incoming request passes through a single middleware file (`middleware.ts`) before reaching any page or API route. This middleware does two jobs:

1. Applies a Content Security Policy header and other security headers to every response.
2. Enforces a default deny rule on all `/api/*` routes: unless a route is explicitly listed as public, the request must carry a valid admin session cookie or it is rejected with HTTP 401, before the route's own code even runs.

Public routes are the ones that intentionally do not require an admin session because they carry their own credential instead: the public booking form, the contact form, the connector's secret token flows, and the family's secret token flows.

Each individual API route also independently checks authorization again inside its own code. This is intentional duplication (defense in depth), so a mistake in the middleware's route list alone cannot expose a route.

---

## 6. Database design and how data is stored

### 6.1 Where the data physically lives

The database is PostgreSQL 16, running inside a Docker container. In local development, the container's data directory is backed by a Docker named volume, which is Docker's own managed storage area on the host machine. This means the data survives container restarts and rebuilds. It is not a plain folder you can browse directly in Finder or File Explorer, it lives inside Docker's internal storage.

In production, the same Postgres database would typically be a managed database service (for example, a managed Postgres instance from the hosting provider), which handles its own backups and storage.

To view the actual data, three options exist:
- Prisma Studio (`npx prisma studio`), a visual, spreadsheet style browser at `http://localhost:5555`
- Direct SQL access via `psql` inside the container
- Any standard PostgreSQL desktop client (TablePlus, DBeaver, pgAdmin, Postico), connecting with the credentials in the `.env.local` file

### 6.2 Schema and tables

The schema is defined in `prisma/schema.prisma` and version controlled. Every change to it produces a numbered migration file in `prisma/migrations/`, which is how the schema is deployed to any environment, by replaying the same migration history in order. Nothing about the schema is created by hand in production, it is always the result of applying these committed migration files.

The tables are:

**Booking**: the central record. Holds the patient's name and phone, the assigned hospital, the appointment date and time, its current status (`PENDING`, `CONFIRMED`, `IN_PROGRESS`, `COMPLETED`, or `CANCELLED`), which connector is assigned, the OTP issued to verify the connector's identity in person, two separate secret tokens (one for the connector's link, one for the family's link), the family's phone number, and timestamps for when it was created, last updated, and completed.

**LocationPing**: one row per GPS location update sent by the connector's device during an active visit. Stores latitude, longitude, accuracy, heading, speed, and a flag marking the ping as suspicious if it fails a basic anti spoofing check. Only the most recent 50 pings per booking are retained, older ones are deleted automatically as new ones arrive.

**Checkpoint**: milestone events during a visit, for example patient picked up, arrived at hospital, visit started, heading home, patient home. Each type can only be logged once per booking.

**Connector**: the escort staff member's profile: name, phone, languages spoken, city, current status (available, on a visit, or off duty), and their booking history through a relation.

**Contact**: messages submitted through the public contact form.

**Feedback**: the star rating (1 to 5) and optional comment left by the family or patient after a completed visit. Limited to one submission per booking per role.

**Incident**: emergency or issue reports, which can be raised by the connector, the family, the admin, or automatically by the system itself (the live location watchdog). Has a status of open, acknowledged, or resolved.

**Activity**: an audit log. Every meaningful action across the system (admin logins and logouts, booking status changes, checkpoints, emergencies) writes one row here, giving a chronological record of what happened.

**User, Account, Session, VerificationToken**: the standard NextAuth table set, used only for the optional customer Google sign in feature. `User` holds the customer's profile and links to any bookings made while signed in.

### 6.3 How records connect to each other

A Booking optionally belongs to one Connector and optionally to one signed in User. A Booking has many LocationPings, many Checkpoints, many Feedback entries, and many Incidents, all of which are automatically deleted if the parent Booking is ever deleted (cascade delete), so there are never orphaned tracking records.

### 6.4 How secrecy is handled at the data level

Two random, unguessable tokens are generated per booking rather than using the public facing booking reference (which follows a predictable pattern such as `KZ-2026-014`) as a credential anywhere:

- `connectorToken`: a 32 character random hex string, generated the moment a booking is confirmed. This is the only credential accepted by the OTP verification, live location ping, and checkpoint endpoints. It is deliberately erased from the database (set back to null) the moment a visit completes, so the link in an old WhatsApp message stops working after the visit ends.
- `familyToken`: a similar random token, used for the family's live tracking and feedback link. It remains valid for 48 hours after the visit completes, then requests against it are rejected with an expired response.

The OTP itself is a 6 digit number generated using a cryptographically secure random number generator, never a predictable counter or timestamp based value.

---

## 7. Full API reference

All endpoints are under `/api`. "Public" means no admin session cookie is required (the route uses its own secret token or is intentionally open, such as the public booking form). "Admin" means the request must carry a valid admin session cookie, enforced both by the middleware and again inside the route itself.

| Endpoint | Method | Access | Purpose |
|---|---|---|---|
| `/api/health` | GET | Public | Checks the app is running and can reach the database. Used by the hosting provider's health check and uptime monitors. |
| `/api/admin/session` | GET | Public (checks the cookie itself) | Reports whether the current admin session is valid. |
| `/api/admin/session` | POST | Public | Admin login. Accepts a password, sets an HttpOnly session cookie on success. Rate limited to 5 attempts per 15 minutes per IP address. |
| `/api/admin/session` | DELETE | Public | Admin logout, clears the session cookie. |
| `/api/auth/[...nextauth]` | GET, POST | Public | NextAuth's own handler for the Google sign in flow. |
| `/api/public/bookings` | POST | Public | The website's public booking form. Creates a new booking with status PENDING. Rate limited to 5 per hour per IP. Includes a hidden honeypot field to silently drop bot submissions. |
| `/api/bookings` | GET | Admin | Lists bookings for the admin dashboard, with filtering and pagination. |
| `/api/bookings` | POST | Admin | Creates a booking directly from the admin panel (phone or walk in bookings). |
| `/api/bookings/[id]` | GET | Admin | Fetches a single booking's full detail. |
| `/api/bookings/[id]` | PUT | Admin | Updates a booking. This is the route that generates the connector token the moment status is changed to CONFIRMED, and the route that revokes tokens and sets the completion timestamp when status becomes COMPLETED. |
| `/api/bookings/[id]` | DELETE | Admin | Deletes a booking. |
| `/api/bookings/[id]/notify` | POST | Admin | Manually re-sends the connector's WhatsApp link for a booking. |
| `/api/bookings/export` | GET | Admin | Downloads bookings as a CSV file. |
| `/api/connectors` | GET | Admin | Lists all connectors. |
| `/api/connectors` | POST | Admin | Creates a new connector profile. |
| `/api/connectors/[id]` | GET, PUT, DELETE | Admin | View, update, or remove a single connector. |
| `/api/connectors/export` | GET | Admin | Downloads connectors as a CSV file. |
| `/api/contact` | GET | Admin | Lists contact form submissions. |
| `/api/contact` | POST | Public | Accepts a new contact form submission. Rate limited to 5 per hour per IP, includes a honeypot field. |
| `/api/contact/export` | GET | Admin | Downloads contact submissions as a CSV file. |
| `/api/customers` | GET | Admin | Powers the "Customer 360" view: a signed in user's or phone number's full history across bookings, feedback, and incidents. |
| `/api/me/bookings` | GET | Public (requires a signed in customer session, not an admin session) | Returns the signed in customer's own booking history for the account page. |
| `/api/verify-otp` | POST | Public, requires the connector token | The connector enters the OTP shown by the patient. On success the booking moves to IN_PROGRESS and the live tracking link is sent out. Rate limited to 20 attempts per 15 minutes per IP, and separately locked out for 15 minutes after 5 wrong attempts against the same booking. |
| `/api/checkpoints` | GET | Admin | Lists all checkpoints logged for a booking. |
| `/api/checkpoints` | POST | Public, requires the connector token | Logs a visit milestone (picked up, arrived, visit started, patient home, and so on). Refuses to accept the update unless a GPS ping has arrived in the last 5 minutes. Logging the final "patient home" checkpoint automatically completes the booking, revokes the connector token, and sends the feedback invitation. |
| `/api/tracking` | GET | Admin | Returns the latest GPS location for a booking. |
| `/api/tracking` | POST | Public, requires the connector token | Accepts a GPS location update from the connector's device during an active visit. Includes a basic anti spoofing check (rejects impossible speed jumps between two consecutive points). Rate limited to 10 per minute per token. |
| `/api/tracking/batch` | GET | Admin | Returns the latest location for multiple bookings in one call, used by the admin Emergency tab to avoid making one request per active visit. |
| `/api/booking-by-token` | GET | Public, requires the connector token | Used by the connector's own tracking page to load booking detail without exposing anything by the public reference number. |
| `/api/booking-by-family-token` | GET | Public, requires the family token | Same idea, for the family's tracking page. |
| `/api/feedback` | GET | Admin | Lists all submitted feedback. |
| `/api/feedback` | POST | Public, requires the family token | Submits the 1 to 5 star rating and comment. Only accepted once the booking is COMPLETED, only within 48 hours of completion, and only once per booking. Rate limited to 10 per hour per IP. |
| `/api/incidents` | GET | Admin | Lists incident/emergency reports. |
| `/api/incidents` | POST | Public, requires a connector, family, or admin credential depending on who is reporting | Raises a new incident. Rate limited to 10 per hour per IP. |
| `/api/incidents` | PATCH | Admin | Updates an incident's status (acknowledge or resolve). |
| `/api/activity` | GET | Admin | Returns the audit log feed shown on the dashboard. |
| `/api/activity` | POST | Admin | Used internally to write a manual activity log entry. |
| `/api/kpis` | GET | Admin | Returns the aggregate numbers shown on the dashboard (totals, completion rates, ratings, date range comparisons). |

---

## 8. Workflow: the customer's point of view

1. The customer visits the public website and opens the booking page, either as a guest or after signing in with Google (sign in is optional and only affects whether the booking is linked to an account for future reference).
2. They fill in the patient's name and phone number, a mandatory family contact number, the hospital, the date and time, and any notes, then submit.
3. The system creates the booking with status PENDING and shows them a booking reference number (for example `KZ-2026-014`), along with a WhatsApp shortcut to reach the company directly if needed.
4. The company's operations team reviews the booking and assigns a connector. The moment the booking status is set to CONFIRMED, the system generates a one time OTP and a secret verification link, then sends the OTP to the customer over WhatsApp and the link to the assigned connector.
5. On the day of the visit, when the connector arrives, the customer reads the OTP out loud (or shows it) so the connector can enter it and confirm they are the correct assigned person.
6. Once verified, the visit begins. The customer and the family both receive a live tracking link over WhatsApp. This link shows the connector's live location, updating automatically, along with a running list of milestones (picked up, en route, arrived, and so on).
7. If anything goes wrong, the customer or family can raise a problem report directly from the tracking link.
8. When the visit ends and the connector confirms the patient is safely home, the booking is marked complete. The customer and family receive a final WhatsApp message, and the tracking link now shows a feedback form instead, open for 48 hours, where they can leave a star rating and comment.

---

## 9. Workflow: the company's (admin/operations) point of view

1. Operations staff sign in to the admin panel with a shared password. The session lasts 24 hours and is stored as a signed, HttpOnly cookie so it cannot be read or tampered with by page scripts.
2. The dashboard shows key numbers at a glance: total bookings, completion rate, active visits, average rating, and a red alert banner if any incident is currently open.
3. New PENDING bookings (from the website, or entered manually for phone bookings) appear in the Bookings tab. Staff assign an available connector and change the status to CONFIRMED. This single action triggers the system to generate the OTP and secret tokens and to send the relevant WhatsApp messages automatically, no separate step is needed.
4. Staff manage the pool of connectors in the Connectors tab: adding new ones, updating their status (available, on a visit, off duty), and their languages and coverage city.
5. The Emergency tab shows every currently active (IN_PROGRESS) visit with its live location and freshness, plus any open incident reports, with buttons to acknowledge or resolve them.
6. The Feedback tab shows every rating and comment received, with running averages.
7. The Contacts tab shows every message submitted through the public contact form.
8. The Reports tab and dashboard both support exporting bookings, connectors, and contacts as CSV files for offline reporting.
9. Every login, logout, status change, checkpoint, and emergency is written to an audit trail (the Activity log), visible on the dashboard, so there is always a record of who did what and when.
10. If a connector's device stops sending location updates for more than four minutes during an active visit, the system itself (not a staff member) automatically opens an emergency incident and sends a WhatsApp alert both to a configured admin alert number and to the family, without anyone needing to notice manually first.

---

## 10. Workflow: the connector's point of view

1. The connector receives a WhatsApp message once a booking is confirmed, containing the booking details and a private link. This link is not the public booking reference, it is a long random token that only the assigned connector has.
2. Opening the link takes them to their visit page. The page walks them through three steps: verify the OTP, enable live location, then begin the ride.
3. On arrival, the connector asks the patient or family for the 6 digit OTP shown on the confirmation message, and enters it. If it is wrong five times, the link locks for 15 minutes as a brute force protection.
4. Once verified, the connector is asked to enable location sharing in their browser. The system will not allow the ride to progress past this point without a live GPS signal, this is enforced by the server, not only the interface. Location pings are sent automatically roughly every 20 seconds while the visit is active.
5. As the visit proceeds, the connector logs each milestone from a checklist: patient picked up, en route to hospital, arrived at hospital, visit started, visit ended, heading home, and finally patient home. Each milestone can only be logged once, and each one is rejected by the server if the GPS signal has gone stale (no ping in the last five minutes), which prevents someone from marking progress without actually being there with location on.
6. If a real emergency happens, there is a dedicated emergency button on the connector's page at all times, which immediately raises an incident visible to the operations team.
7. Logging the final "patient home" milestone automatically completes the booking. The connector's access link is immediately deactivated (the secret token is erased from the database), so it cannot be reused or shared afterward. The patient and family are notified automatically that the visit is complete.

---

## 11. Security measures

- Every `/api/*` route is denied by default unless explicitly allow listed, enforced at the middleware layer before any route specific code runs, and enforced a second time inside each route.
- The admin password and the session signing secret have no usable fallback value in a production environment. If they are not explicitly configured, the application refuses to serve requests rather than silently falling back to a known default, which was a real risk in the original version of this codebase.
- Admin session cookies are HttpOnly (not readable by page JavaScript), signed with HMAC SHA-256, and marked Secure in production (only sent over HTTPS).
- Passwords and OTPs are compared using constant time comparison functions, not simple equality checks, to prevent timing based guessing attacks.
- All public facing write endpoints are rate limited per IP address or per token, with specific limits documented in the API reference table above.
- The contact form and public booking form both include a hidden honeypot field that silently rejects automated bot submissions.
- OTP verification and all live tracking actions are keyed to a long random secret token generated per booking, never to the public, predictable booking reference number, so outsiders cannot guess or enumerate their way into another customer's visit.
- The connector's access token is permanently erased the moment a visit completes, so old WhatsApp messages cannot be replayed later.
- The family's tracking and feedback link expires 48 hours after visit completion.
- A Content Security Policy header, HSTS header, and standard hardening headers (nosniff, frame options, referrer policy, permissions policy) are applied to every response.
- Every input from a client is validated against an explicit schema (built with Zod) before it is used, covering type, length, format, and allowed values.
- GPS location updates include a basic anti spoofing check that flags a ping as suspicious if it implies impossible travel speed since the previous point.

---

## 12. Known scaling limits (documented, not yet a problem at current scale)

Two parts of the system assume the application runs as a single, continuously running process rather than multiple parallel copies:

- The rate limiter keeps its counters in memory rather than in a shared store. If the application were ever run as more than one instance behind a load balancer, each instance would count separately, effectively multiplying the stated limits.
- The automatic emergency watchdog, which checks every active visit once a minute for a lost signal, also runs as an in-process timer. Running more than one instance would cause duplicate emergency alerts to be sent for the same event, not a missed alert, but a repeated one.

Both are intentional, documented simplifications appropriate for the current scale of a single small hosted container. The upgrade path for both, if the platform ever needs to run more than one instance, is to move the shared state into Redis (for the rate limiter) and to move the watchdog into its own single dedicated worker process or add a database level lock (for the emergency check). This is not built today because there is no current traffic that would justify it.

This is also why the platform cannot run on a fully serverless host (such as Vercel in its default mode): a serverless platform does not guarantee a single, continuously running process between requests, which the watchdog timer specifically requires.

---

## 13. Testing

- Unit tests (Vitest) cover the pure logic in the `lib/` folder: input validation rules, date range calculations, CSV generation, and the fail-closed secret handling.
- End to end tests (Playwright) simulate a real browser and cover: the homepage loading without console errors, a guest successfully submitting a booking, validation correctly blocking an incomplete booking submission, and admin login both succeeding and correctly rejecting a wrong password.
- Continuous integration runs on every push to the main branch and on every pull request: dependency install, Prisma client generation, database migration, a schema drift check (confirming the committed migration files actually produce the schema defined in `schema.prisma`, catching any case where someone edited the schema without generating a matching migration), linting, a full TypeScript type check, the automated test suite, and finally a full production build, to catch any build breaking change before it merges.

---

## 14. Summary of what is not implemented / intentionally out of scope

- No payment processing of any kind.
- No native mobile application, the connector and family experiences are both mobile responsive web pages, not app store apps.
- No multi user admin accounts or role based permissions, the admin panel uses a single shared password for the whole operations team.
- No error tracking service (such as Sentry) wired in yet, though the structured logging already in place would make adding one straightforward.
- No automated database backup strategy configured for self hosted Postgres, this would come from the hosting provider's managed database offering if used, or would need to be set up separately (for example a scheduled export) otherwise.
