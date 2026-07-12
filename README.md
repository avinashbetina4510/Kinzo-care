# KinZo Care — Website

**Connecting Care. Simplifying Healthcare.**

## Setup

### Prerequisites

Install Node.js (v18 or higher): https://nodejs.org

### Install & Run

```bash
cd kinzocare
npm install
npm run dev
```

Open http://localhost:3000

### Admin Dashboard

| | |
|---|---|
| URL | http://localhost:3000/admin |
| Password | `kinzocare2026` |

> The admin dashboard manages bookings, connectors, contacts, KPIs, and CSV exports.

### Starting the Server (Recommended)

Uses pm2 to keep the server stable on port 3000 always:

```bash
export PATH="$HOME/.nvm/versions/node/v20.20.2/bin:$PATH"
cd /Users/avinashb/kinzocare
pm2 start ecosystem.config.js
```

To stop:
```bash
pm2 stop kinzocare
```

To restart:
```bash
pm2 restart kinzocare
```

### Build for Production

```bash
npm run build
npm start
```

## Project Structure

```
kinzocare/
├── app/                    # Next.js App Router pages
│   ├── layout.tsx          # Root layout (Navbar, Footer, WhatsApp FAB)
│   ├── page.tsx            # Home page (all sections)
│   ├── privacy/            # Privacy Policy page
│   ├── terms/              # Terms of Service page
│   └── globals.css         # Design system CSS
├── components/
│   ├── shared/             # Navbar, Footer, WhatsApp FAB
│   └── marketing/          # All landing page sections
│       ├── Hero.tsx
│       ├── TrustStrip.tsx
│       ├── ServiceCards.tsx
│       ├── HowItWorks.tsx
│       ├── ForFamilies.tsx
│       ├── ConnectorSection.tsx
│       ├── PricingTeaser.tsx
│       └── ContactSection.tsx
├── lib/utils.ts
├── tailwind.config.ts      # KinZo brand colors and design tokens
└── package.json
```

## Brand Colors

| Name         | Hex       | Usage                          |
|--------------|-----------|--------------------------------|
| Orange       | `#E87722` | CTAs, logo, key headings       |
| Navy         | `#1B3A4B` | Hero background, footer        |
| Teal         | `#2AB5A0` | Highlights, icons, philosophy  |
| Dark         | `#1A1A2E` | Body text                      |
| Muted        | `#6B7280` | Secondary text                 |

## Contact Details (live in code)

- Phone: +91 94920 62113
- Email: care@healthconnectors.in
- Hours: Mon–Sat, 9 AM–6 PM
- WhatsApp: https://wa.me/919492062113
