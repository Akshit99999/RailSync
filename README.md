# RailSync 🚂 — Indian Railways Live Telemetry, PRS & GIS Engine

An interactive, high-fidelity Indian Railways telemetry, route intelligence, and passenger reservation tracking web application, with **RailCare** for journey-aware passenger support. Built with **Next.js 16 (App Router)**, **React 19**, **Tailwind CSS**, **Leaflet GIS**, **Zustand**, **React Context API**, **MySQL 8**, **Web Audio API**, and **Web Speech API**.

Compliant with full-stack **Front-End Engineering (FEE)** and **Relational Database Management Systems (DBMS)** curriculum specifications.

---

## 📚 Technical Documentation & System Blueprints

| Guide | Description | Link |
|---|---|---|
| **System Flow & Workflows** | Master end-to-end operational flow: boot lifecycle, feature workflows, auth, RailCare, motion physics, audio synthesis, and resilience decision trees. | [`FLOW.md`](FLOW.md) |
| **System Architecture** | Multi-tier topology, layer breakdown, sequence diagrams, data flow pipelines, and the MySQL schema. | [`ARCHITECTURE.md`](ARCHITECTURE.md) |
| **Architecture Decisions** | Architecture Decision Records (ADRs) explaining technical trade-offs and rationale. | [`DECISIONS.md`](DECISIONS.md) |
| **Component Reference** | Deep dive into every component, hook, store, and utility: what it does, how it works, functions called, and terminology glossary. | [`COMPONENTS.md`](COMPONENTS.md) |
| **Design System** | Colors, typography, layout, components, and the design rules. | [`DESIGN.md`](DESIGN.md) |
| **Product Brief** | Users, purpose, positioning, and constraints. | [`PRODUCT.md`](PRODUCT.md) |
| **RailCare Plan** | The build plan for RailCare and how the delivered build differs from it. | [`RAILCARE_PLAN.md`](RAILCARE_PLAN.md) |
| **Database Schema** | MySQL 8 schema: roles, permissions, users, sessions, audit, saved items, railway tables, and RailCare tables. | [`db/schema.sql`](db/schema.sql) |

---

## 🔐 Accounts, MySQL, and Role-Based Access

RailSync uses MySQL as its only database and SQL dialect. Users register with email and password, sessions are stored as hashed tokens in `auth_sessions`, and access is enforced on the server with roles and permissions.

| Role | Access |
|---|---|
| `passenger` | Account, saved trains, saved PNRs, public tools, RailCare preferences and reports |
| `operator` | Passenger access plus `/operations`, `/operations/railcare` review queue |
| `admin` | Operator access plus `/admin/users`, `/admin/audit`, `/admin/railcare` |

### Local setup

MySQL 8 must be running before the app can serve accounts, saved items, or RailCare pages.

```bash
cp .env.example .env.local
# Set MYSQL_* credentials in .env.local
npm install
npm run db:setup
npm run db:check
npm run dev
```

Register normally, then promote the first local account:

```bash
npm run db:set-role -- you@example.com admin
```

The schema is defined in [`db/schema.sql`](db/schema.sql). It is seeded by [`db/seed.sql`](db/seed.sql) (railway data) and [`db/seed-railcare.sql`](db/seed-railcare.sql) (sample RailCare records). The database-first design keeps sessions, throttling, roles, permissions, saved items, audit records, and RailCare records in MySQL only.

| Script | Purpose |
|---|---|
| `npm run db:setup` | Create the database, apply the schema, and run the seeds |
| `npm run db:check` | Report connection, table, and seed status |
| `npm run db:set-role -- <email> <role>` | Change a user's role |
| `npm run db:demo` | Create or reset the demo accounts |

---

## 🩺 RailCare — journey-aware passenger support

RailCare connects health, accessibility, and station assistance to the train, route, and coach a passenger is using. Public browsing stays open; preferences and reports need an account; operators review reports; admins manage the directory.

| Surface | Route | Access |
|---|---|---|
| Journey desk (route support, boarding guidance, checklist, quick-help card) | `/railcare` | Public (preferences add private `For you` markers) |
| Station support | `/railcare/stations/[code]` | Public |
| Facility directory | `/railcare/directory` | Public |
| Travel-health library | `/railcare/health` | Public |
| Accessibility preferences | `/railcare/preferences` | Signed in |
| Report a facility issue / My reports | `/railcare/reports/new`, `/railcare/reports` | Signed in |
| Operator review queue | `/operations/railcare` | `railcare.reports.review` |
| Admin (facilities, sources, coverage, moderation, audit) | `/admin/railcare` | `railcare.facilities.manage` |

### Demo accounts

```bash
DEMO_PASSWORD='choose-a-password' npm run db:demo
```

This creates or resets three accounts (all with the password you pass above):

| Email | Role |
|---|---|
| `demo.passenger@railsync.dev` | passenger |
| `demo.operator@railsync.dev` | operator |
| `demo.admin@railsync.dev` | admin |

### Demo flow

1. Signed out, open `/railcare?train=12952&date=12-12-2026&coach=B2` and point out the sample route and unverified facility stamps.
2. Open `/railcare/stations/BRC` to show directions, schematic, sources, and coverage gaps.
3. Sign in as the demo passenger, save preferences, and return to the journey to see `For you` markers, the checklist, and the quick-help card (train, coach, next stop, date only).
4. Submit a report from a facility row; the receipt shows `Unverified · RC-…`.
5. Sign in as the demo operator, open `/operations/railcare`, start and resolve the report with a facility update.
6. Return to the station page: the facility now shows `VERIFIED` with the operator timestamp.
7. Sign in as the demo admin and open `/admin/railcare` to add a source or facility and review the audit tab.

Seeded facilities are `is_sample = 1` and unverified. A report never changes a public record until an operator resolves it, and no RailCare action sends anything to railway staff.

---

## 🌟 Key Features Overview

### 1. 🌐 Brand Home & Two Workspaces (`app/page.js`)
- **Layered Wordmark**: `components/LayeredLogo.js` renders the RailSync and RailCare names as layered brandmarks.
- **Two Equal Workspaces**: The home page presents RailSync (`/overview`) and RailCare (`/railcare`) as peers, each with a code label, purpose line, and one action.
- **Featured Service Card**: Train `12952` with route, distance, journey time, halts, and runs-per-week, plus a direct link to running status and the station board.
- **Display Controls**: A `3D` toggle (`railsync_3d` local storage key, `data-rail-3d` attribute) and a light/dark theme toggle.
- **Direct Entries**: A thin-rule row links to running status, station board, RailCare, PNR status, and fares.
- **Sample-Data Label**: The header states `Sample data` so simulated values are not mistaken for live data.

> The older art-directed components (`HomePage.js`, `StereoscopicTitle.js`, `MagneticButton.js`, `CustomCursor.js`, `SignalField.js`, `ScrollFeatures.js`, `WatchlistDrawer.js`) are still in the repository but are not mounted by any route. Treat their descriptions as reference, not as current behavior.

### 2. 🛰️ Live GPS Telemetry & GIS Route Corridor (`components/LiveTracker.js` & `TrackMap.js`)
- **Leaflet GIS Map**: Renders full railway corridor track polylines with CSS filter inversion for dark-mode mapping without paid map API keys.
- **Directional Locomotive Marker**: Mathematical forward azimuth calculations that dynamically rotate the locomotive marker according to live bearing.
- **Vertical Permanent Way Route Ribbon**: Shows physical rail sleepers, platform assignments, intermediate halt durations, and 3-aspect signal lamps:
  - 🟢 **Green (Line Clear)**: On time (delay ≤ 5 mins)
  - 🟡 **Amber (Caution)**: Minor delay (5–25 mins)
  - 🔴 **Red (Danger)**: Major delay (> 25 mins)
- **Telemetry HUD**: Live speed gauge (km/h), last reported station, next upcoming stop, and automated 30-second interval polling with cleanup.
- **Bilingual Public Address Broadcast**: One-click broadcast of train arrival voice announcements in Hindi and English.
- **Star Watchlist**: 1-click pinning to user's persistent train watchlist.

### 3. 🔍 Train & Route Search Engine (`components/SearchSection.js`)
- Dual-mode search: Direct **Train Number** lookup or **Between Stations** search.
- Powered by reusable **`StationSelect`** fuzzy autocomplete with keyboard navigation (`ArrowUp`, `ArrowDown`, `Enter`) and click-outside DOM cleanup.
- **Origin / Destination Station Swap**: Smooth animated reversal of station pairs.
- **Direct Cart Booking**: Quick modal to select class (1A, 2A, 3A, SL), quota (General, Tatkal, Ladies, Senior Citizen), passenger count, and add to the journey reservation cart.

### 4. 🚉 Electronic Platform Split-Flap Board (`components/StationBoard.js`)
- Inspired by mechanical platform display boards at major Indian terminals.
- Autocomplete search across all 7,300+ stations with lookahead filters: **Next 2 Hours, 4 Hours, or 8 Hours**.
- Directional movement filters: **Departures**, **Arrivals**, or **All**.
- **Platform Coach Halting Position Visualizer**: Embedded visual schematic showing exact coach alignment (Engine, EOG, GS, S1–S4, PC, B1–B4, A1–A2, H1) relative to platform markers (Pillars 1 to 24).
- **Public Address Audio Announcement**: Broadcasts authentic platform announcements for any scheduled train.

### 5. 🎫 PNR Status & PRS Reservation Schematics (`components/PnrSection.js`)
- 10-digit PNR validator with preloaded sample test button (`2458910243`).
- Formatted as an authentic **IRCTC PRS Dot-Matrix Chart** with perforated paper styling.
- **Visual Train Rake Composition** (`components/CoachLayout.js`): Highlights the passenger's exact coach in glowing station yellow.
- **8-Berth Compartment Bay Cutaway** (`components/BerthMap.js`): Compartment layout detailing Lower Berth (Window), Middle, Upper, Side Lower, and Side Upper.
- **⭐ Save PNR to Tracker**: Pins the PNR to the user's persistent tracker.
- **🖨️ Print Digital Boarding Pass**: Opens an authentic printable IRCTC Electronic Boarding Pass with scannable QR Code (`components/DigitalTicketModal.js`).

### 6. 💰 Telescopic Fare Matrix & Calculator (`components/FareCalculator.js`)
- Distance slider (50 km to 2,800 km) and station-pair distance auto-calculation.
- Authentic **IRCTC Telescopic Slabs Formula**: Base rates decrease at 500 km and 1,000 km thresholds for economical long-distance travel.
- Class multipliers: **1A, 2A, 3A, 3E, CC, SL, 2S**.
- Detailed itemized receipt: Base Fare + Superfast Supplement + Computerized Reservation Fee + Tatkal/Concession Surcharge + 5% AC GST.
- Instant **"Book / Add to Journey Cart"** integration.

### 7. 📊 Role-Protected Operational Control Desk (`components/ControlDashboard.js`, `/operations`)
- Mini-project powered by **Zustand** (`store/useDashboardStore.js`).
- Live operational KPIs: **Network Punctuality (94.8%)**, **Active Rakes (13,420)**, **Average Delay (7.4m)**, **Line Clear Signal Health (98.6%)**, **Daily Commuters (24.2M)**, and **OHE Traction Power (4,890 MW)**.
- Multi-zonal telemetry breakdown with interactive filters: **ALL, NR, WR, CR, SR, ER, SCR**.
- Real-time caution orders feed with dismiss actions.
- Asynchronous telemetry refresh demonstrating standardized lifecycle states: `idle | loading | success | error`.

### 8. 🛒 Journey Reservation Shopping Cart (`store/useCartStore.js` & `components/CartDrawer.js`)
- Mini-project implementing state persistence with Zustand `persist` middleware.
- Slide-over Journey Cart drawer with live badge count in Navbar.
- Promo coupon engine:
  - `RAIL10` (10% flat discount)
  - `STUDENT20` (20% student concession discount)
  - `TATKAL0` (5% early-bird rebate)
- Checkout simulation that generates confirmed PNR allocations and launches the printable Digital Boarding Pass.

### 9. 🔊 Native Web Audio & Web Speech Synthesizers (`lib/audio-chime.js`)
- **4-Tone Indian Railways Station Chime**: Pure mathematical oscillator synthesis using native Web Audio API (zero external MP3 files):
  - Tone 1: **G4** (392.00 Hz)
  - Tone 2: **C5** (523.25 Hz)
  - Tone 3: **D5** (587.33 Hz)
  - Tone 4: **G5** (783.99 Hz, sustained bell decay)
- **Bilingual Text-to-Speech Voice Engine**: Browser-native Web Speech API (`window.speechSynthesis`) speaking authentic Indian Railway announcements in Hindi and English.
- **Classic Train Horn**: `playTrainHorn()` synthesizes a twin-tone electric horn with two blasts. The header sound button and the 3D coach panel button play it. No audio files are used.

### 10. 🆘 RailMadad 139 Emergency Helpline Desk (`components/EmergencyDrawer.js`)
- Slide-over drawer with one-click copy and quick dial for emergency numbers:
  - **139** (Unified Indian Railways 24x7 Helpline)
  - **182** (Railway Protection Force - RPF)
  - Women Passenger Safety Desk (Operation Meri Saheli)
  - Medical Emergency onboard train

### 11. ⭐ Saved Trains & PNR Tracker (`/account`, `components/WatchlistDrawer.js`)
- Saved trains and saved PNRs are stored per account in MySQL (`user_saved_trains`, `user_saved_pnrs`) and shown on `/account`.
- The client calls `/api/account/saved-trains` and `/api/account/saved-pnrs` to add, list, and remove saved items.
- Quick-access chips remain in `PnrSection`, `LiveTracker`, and `SearchSection`. The `WatchlistDrawer` component is retained but not mounted.

### 12. 🔐 Accounts, Roles & Audit (`app/login`, `app/account`, `app/admin`)
- Register, sign in, and sign out with an `httpOnly` session cookie. Sessions are hashed in MySQL.
- Three roles: `passenger`, `operator`, and `admin`. Permissions are checked on the server.
- Account page for saved trains and saved PNRs.
- Admin pages for users and role changes (`/admin/users`), the audit log (`/admin/audit`), and RailCare administration (`/admin/railcare`).
- Login throttling is stored in MySQL. Role changes and moderation actions write to `audit_log`.

### 13. 🌐 Bilingual Interface and Announcements
- One control switches the interface between **English** and **हिंदी** in the brand home, RailSync header, and RailCare chrome. The choice is saved in `localStorage` (`railsync_ui_language`) and sets `<html lang>`.
- Announced messages follow the switch: Hindi UI speaks **Hindi then English**; English UI speaks English.
- The dictionary is `lib/i18n.js`. It covers the shared chrome, brand home, navigation, and RailCare tab names. Tool results, forms, RailCare records, articles, and admin screens stay in English for now.
- The existing `hi` / `en` / `both` control stays as a manual override for announcements.

### 14. ⚡ Retained Motion Components (`components/StereoscopicTitle.js`, `components/RandomLogoArrival.js`)
- Dual-layer editorial typography with an offset overprint shadow, GSAP spring pop, pointer parallax, and trajectory entry for the locomotive brandmark.
- These components are not mounted by any current route. The layered wordmark (`components/LayeredLogo.js`) is the current brand treatment.

---

## 🏛️ System Architecture & PE-I Curriculum Mapping

This project maps directly against the standard computer science curriculum requirements:

| Module / Topic | Implementation in RailSync | Key Files |
| :--- | :--- | :--- |
| **HTML5 & Semantic Web** | Semantic elements (`<header>`, `<nav>`, `<main>`, `<section>`, `<article>`, `<footer>`, `<time>`, `<figure>`), strict accessibility labels, ARIA roles. | `app/layout.js`, `app/page.js`, `components/Navbar.js` |
| **CSS3 & Design Tokens** | Dual dark/light theme tokens via CSS variables (`--station-yellow`, `--bg-canvas`, `--surface-card`), Tailwind CSS, Flexbox & CSS Grid. | `app/globals.css`, `tailwind.config.js` |
| **ES6+ Modern JavaScript** | Promises, `async`/`await`, destructuring, spread/rest operators, arrow functions, ES Modules (ESM). | `lib/audio-chime.js`, `lib/railkit.js`, `lib/mysql.js` |
| **DOM Manipulation & Web APIs** | Synthetic events, DOM outside-click listeners via `useRef`, Web Audio API oscillators, Web Speech API speech synthesis. | `lib/audio-chime.js`, `components/forms/StationSelect.js` |
| **SPA Navigation & Page Structure** | Single Page Application with deep linking, breadcrumbs, `window.history.pushState`, and `popstate` browser back/forward routing. | `app/page.js`, `components/Navbar.js` |
| **Interactive Physics & Kinetic GSAP** | Spring physics kinetic headline, 3D card perspective tilt, dual-layer cursor, and HTML5 particle canvas mesh. | `components/StereoscopicTitle.js`, `components/SignalField.js` |
| **Context API State Architecture** | Global application state management (theme, language, audio, toast notifications, emergency drawer, watchlist) vs local state. | `context/AppContext.js`, `components/ToastContainer.js` |
| **Zustand State Management** | Modern lightweight Redux alternative. Implements Shopping Cart mini-project with pricing math, coupon engine, and local storage persistence. | `store/useCartStore.js`, `components/CartDrawer.js` |
| **Async State Handling** | Standardized asynchronous state modeling (`idle`, `loading`, `success`, `error`) with retry logic and error banners. | `store/useDashboardStore.js`, `components/ControlDashboard.js` |
| **Form Handling & Validation** | Reusable controlled input suite (`FormInput`, `StationSelect`, `SelectDropdown`) with live regex validation and custom `useFormValidation` hook. | `components/forms/*` |
| **Relational DBMS Layer** | MySQL 8 schema with stations, trains, schedules, bookings, passengers, reviews, users, RBAC, sessions, saved items, and audit records. | `db/schema.sql`, `db/seed.sql`, `lib/mysql.js` |

---

## 🗄️ Relational Database Management System (DBMS) Schema

The database layer (`db/schema.sql`) is MySQL 8 (InnoDB, `utf8mb4`) with 23 tables in three groups. See [`ARCHITECTURE.md`](ARCHITECTURE.md#4-database-architecture-mysql-8) for the full table list.

```
Access and accounts          Railway data                 RailCare
───────────────────          ────────────                 ────────
roles                        stations                     railcare_sources
permissions                  trains                       railcare_facilities
role_permissions             train_schedules              railcare_facility_tags
users ──┬── auth_sessions    bookings ── passengers       railcare_preferences
auth_throttle                train_reviews                railcare_reports
audit_log                    schema_migrations            railcare_station_coverage
user_saved_trains                                         railcare_boarding_guides
user_saved_pnrs
```

Relationships: `users` → `auth_sessions`, `user_saved_trains`, `user_saved_pnrs`, `railcare_preferences`; `bookings` → `passengers`; `trains` and `stations` → `train_schedules`; `railcare_facilities` → `railcare_facility_tags`; `railcare_facilities` and `users` → `railcare_reports`. Every RailCare row carries a `source_id`, a `verification_status`, and an `is_sample` flag.

---

## 📂 Project Structure

```
RailSync/
├── app/
│   ├── api/                          # Server route handlers
│   │   ├── auth/                     # login, register, logout, session
│   │   ├── account/                  # saved trains and saved PNRs
│   │   ├── admin/                    # users, role changes, audit, RailCare admin
│   │   ├── operations/railcare/      # operator report review
│   │   ├── railcare/                 # journeys, stations, facilities, preferences, reports
│   │   ├── config/route.js           # Read-only RailKit provider status
│   │   ├── live/route.js             # Running status
│   │   ├── pnr/route.js              # 10-digit PNR inquiry
│   │   ├── search/route.js           # Train search between stations / by number
│   │   ├── station-board/route.js    # Station arrival/departure board
│   │   └── stations/route.js         # 7,300+ stations autocomplete search
│   ├── overview/                     # RailSync workspace (search, live, board, PNR, fares)
│   ├── railcare/                     # RailCare workspace (journey, directory, health, reports, preferences)
│   ├── operations/                   # Control desk and RailCare review queue
│   ├── admin/                        # Users, audit, and RailCare administration
│   ├── account/ login/ register/ welcome/ access-denied/
│   ├── globals.css signal.css railcare.css   # Design tokens and component styles
│   ├── layout.js                     # Root layout: fonts, theme, auth and app providers
│   └── page.js                       # Brand home with the two workspace entries
├── components/
│   ├── railcare/                     # RailCare workbench, station support, admin panels
│   ├── auth/                         # Login, register, account, role badge
│   ├── forms/                        # Reusable form input suite
│   ├── admin/                        # Admin users client
│   └── *.js                          # Feature views, drawers, modals, 3D scenes
├── context/
│   └── AppContext.js                 # Global Context API: watchlist, toasts, lang, audio
├── db/
│   ├── schema.sql                    # MySQL 8 schema (23 tables)
│   ├── seed.sql                      # Railway seed data
│   └── seed-railcare.sql             # Sample RailCare facilities, coverage, boarding guides
├── hooks/                            # Dialog stack, focus trap, escape key, tilt card
├── lib/
│   ├── auth/                         # Sessions, passwords, permissions, throttling, audit
│   ├── railcare/                     # Journey, facilities, coverage, reports, admin, articles
│   ├── audio-chime.js                # Web Audio API 4-tone chime + Web Speech API voice
│   ├── mysql.js                      # MySQL connection pool, query, and transaction helpers
│   ├── railkit.js                    # RailKit SDK adapter & mock data fallbacks
│   └── stations-data.js              # Station database & geospatial coordinates
├── scripts/                          # db-setup, db-check, set-role, demo-accounts
├── store/
│   ├── useCartStore.js               # Zustand store for the journey shopping cart
│   └── useDashboardStore.js          # Zustand store for the operational control desk
├── tests/                            # Vitest suites
├── eslint.config.mjs                 # ESLint configuration
├── next.config.js                    # Security headers and build configuration
├── package.json                      # Scripts and dependencies
└── README.md                         # Project documentation
```

---

## 🛠️ Quickstart Guide

### 1. Clone & Install
```bash
git clone https://github.com/Akshit99999/RailSync.git
cd RailSync
npm install
```

### 2. Configure Environment
RailSync needs MySQL for accounts and RailCare. Train data falls back to the built-in simulator, so it works without a RailKit key.
```env
MYSQL_HOST=127.0.0.1
MYSQL_PORT=3306
MYSQL_DATABASE=railsync
MYSQL_USER=railsync_app
MYSQL_PASSWORD=
```
For live RapidAPI Indian Railways data, also set `RAILKIT_API_KEY`. Provider status is shown read-only under **Sample data / Provider key set** in the navigation header. Keys are configured only on the server and are never stored in the browser.

### 3. Run Development Server
```bash
npm run db:setup
npm run db:check
npm run dev
```
Open **[http://localhost:3000](http://localhost:3000)** in your browser. The home page offers two workspaces: RailSync (`/overview`) and RailCare (`/railcare`).

### 4. Build for Production
```bash
npm run build
npm run start
```

### 5. Instant Theme Testing via URL
- Light Mode: `http://localhost:3000/?theme=light`
- Dark Mode: `http://localhost:3000/?theme=dark`

---

## 👤 Author & Credits

- **Project Lead / Developer:** Akshit Sharma
- **Email:** [akshitsharma684@gmail.com](mailto:akshitsharma684@gmail.com)
- **GitHub Repository:** [https://github.com/Akshit99999/RailSync](https://github.com/Akshit99999/RailSync)
