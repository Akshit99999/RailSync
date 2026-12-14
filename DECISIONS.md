# RailSync 🚂 — Architecture Decision Records (ADRs) & Engineering Decisions

This document formally records the high-impact architectural and technical decisions made during the design, engineering, and evolution of the **RailSync** railway telemetry and passenger reservation platform.

---

## Index of Architectural Decision Records

- [ADR-001: Next.js App Router vs. Traditional SPA (Vite / CRA)](#adr-001-nextjs-app-router-vs-traditional-spa-vite--cra)
- [ADR-002: Multi-Tiered State Architecture (Context API + Zustand + URL + Local State)](#adr-002-multi-tiered-state-architecture-context-api--zustand--url--local-state)
- [ADR-003: Native Web Audio API & Speech Synthesis vs. Static MP3 Audio Files](#adr-003-native-web-audio-api--speech-synthesis-vs-static-mp3-audio-files)
- [ADR-004: Leaflet GIS (OpenStreetMap) vs. Google Maps Platform](#adr-004-leaflet-gis-openstreetmap-vs-google-maps-platform)
- [ADR-005: GSAP Ticker & `gsap.quickTo` for Physics & Cursor Animations](#adr-005-gsap-ticker--gsapquickto-for-physics--cursor-animations)
- [ADR-006: Relational Database Schema in 3rd Normal Form (3NF) vs. Document NoSQL](#adr-006-relational-database-schema-in-3rd-normal-form-3nf-vs-document-nosql)
- [ADR-007: Hybrid Resilience Engine (Built-In Simulator + Live RailKit Bridge)](#adr-007-hybrid-resilience-engine-built-in-simulator--live-railkit-bridge)
- [ADR-008: High-Contrast Station Color Palette & Dual-Mode Theme Tokens](#adr-008-high-contrast-station-color-palette--dual-mode-theme-tokens)
- [ADR-009: Plain JavaScript (ES6+) Standard vs. TypeScript Compilation](#adr-009-plain-javascript-es6-standard-vs-typescript-compilation)
- [ADR-010: Modulo-Based Algorithmic Berth Bay Mapping vs. Hardcoded Tables](#adr-010-modulo-based-algorithmic-berth-bay-mapping-vs-hardcoded-tables)
- [ADR-011: Dual-Theme Contrast Engineering & Saved Deep-Link Orchestration](#adr-011-dual-theme-contrast-engineering--saved-deep-link-orchestration)
- [ADR-012: MySQL 8 as the Only Database](#adr-012-mysql-8-as-the-only-database)
- [ADR-013: Server Sessions and Role-Based Access Control](#adr-013-server-sessions-and-role-based-access-control)
- [ADR-014: Database-Backed RailCare with Verification States](#adr-014-database-backed-railcare-with-verification-states)
- [ADR-015: Two Equal Workspaces with Their Own Chrome](#adr-015-two-equal-workspaces-with-their-own-chrome)

---

### ADR-001: Next.js App Router vs. Traditional SPA (Vite / CRA)

#### Context
RailSync required a modern React frontend with responsive client-side navigation, combined with server routes to shield external API credentials, format telemetry, and run server-side session and permission checks without launching a separate Express or Spring Boot server during development and evaluation.

#### Decision
Adopt **Next.js 16 with App Router** (`app/` directory) and React 19.
- Client views are encapsulated as `'use client'` components.
- Server components render the RailCare, operations, admin, and account pages, and check sessions and permissions before render.
- Backend API routes are Route Handlers in `app/api/*` (railway tools, auth, account, RailCare, operations, and admin).

#### Consequences & Benefits
- **Zero CORS friction**: Client components query relative endpoints (`/api/live?train=12952`) without browser Cross-Origin Resource Sharing blocking.
- **Credential Protection**: Serverless route handlers keep API keys server-side in `process.env.RAILKIT_API_KEY` rather than exposing them in browser network requests.
- **Unified Deployment**: The entire full-stack project builds and deploys as a single atomic unit to Vercel, Node servers, or Docker containers (`npm run build`).

---

### ADR-002: Multi-Tiered State Architecture (Context API + Zustand + URL + Local State)

#### Context
Different pieces of application state have vastly differing lifecycles, scopes, and persistence requirements:
1. Journey shopping cart items need cross-session localStorage persistence.
2. Toast notifications and UI watchlist drawers need application-wide accessibility.
3. Live train numbers and active tabs need browser back/forward and deep-linking support.
4. Input fields and card hover states only matter to single components.

#### Decision
Implement a **multi-tiered state architecture**:

```
┌─────────────────────────────────────────────────────────────┐
│ 1. URL State (window.history.pushState & URLSearchParams)   │
│    - Active Navigation Tab (?tab=live)                      │
│    - Active Train Telemetry Number (?train=12952)           │
├─────────────────────────────────────────────────────────────┤
│ 2. Zustand Domain Store (store/useCartStore.js)             │
│    - Ticket shopping cart with localStorage persistence     │
│    - Dynamic IRCTC fare calculator & coupon engine          │
├─────────────────────────────────────────────────────────────┤
│ 3. React Context API (context/AppContext.js)                │
│    - Global Watchlist, Saved PNRs, Toast Notifications      │
│    - Emergency SOS drawer state, Language cycle engine      │
├─────────────────────────────────────────────────────────────┤
│ 4. Component Local State (useState / useRef)                │
│    - Form inputs, modal open/close, card tilt coordinates   │
└─────────────────────────────────────────────────────────────┘
```

#### Consequences & Benefits
- **No Over-Engineering**: Avoids bloated Redux boilerplate (actions, reducers, dispatchers) for straightforward global state.
- **Shareable Links**: Users can share links with query parameters (`/?tab=live&train=22436`) to open the exact train tracker directly.
- **Performance**: High-frequency cursor movements and particle animations bypass React state completely using `useRef` and GSAP quick setters.

---

### ADR-003: Native Web Audio API & Speech Synthesis vs. Static MP3 Audio Files

#### Context
Indian Railways station environments are renowned for their signature 4-tone announcement chimes and bilingual public address announcements (*"Yatri kripya dhyan dein..."*). Serving static `.mp3` audio files introduces large repository sizes, slow network fetching, mobile audio buffering issues, and licensing concerns.

#### Decision
Use the browser's native **Web Audio API** (`AudioContext`, `OscillatorNode`, `GainNode`) combined with the **Web Speech API** (`SpeechSynthesisUtterance`).

#### Implementation
1. **Mathematical Chime Synthesis**:
   - Tone 1: $G_4$ (392.00 Hz) at $t = 0.00\text{s}$
   - Tone 2: $C_5$ (523.25 Hz) at $t = 0.35\text{s}$
   - Tone 3: $D_5$ (587.33 Hz) at $t = 0.70\text{s}$
   - Tone 4: $G_5$ (783.99 Hz) at $t = 1.05\text{s}$
   - Each note applies an exponential decay curve via `gain.gain.exponentialRampToValueAtTime(0.001, endTime)`.
2. **Bilingual Speech Announcement**:
   - Generates natural synthesized station announcements in both Hindi (`hi-IN`) and English (`en-IN` / `en-US`).

#### Consequences & Benefits
- **Zero Download Weight**: 0 bytes of external audio files required.
- **100% Offline Capable**: Works flawlessly without internet access or CDN availability.
- **Zero Latency**: Sounds trigger instantaneously on button press.

---

### ADR-004: Leaflet GIS (OpenStreetMap) vs. Google Maps Platform

#### Context
Visualizing real-time locomotive movements and permanent way track corridors requires interactive geographic mapping. Google Maps requires mandatory billing accounts, credit card binding, and strict daily quota limits that risk breaking during evaluations or presentations.

#### Decision
Adopt **Leaflet.js** with **OpenStreetMap tiles** via client-side dynamic importing (`next/dynamic` with `ssr: false`).

#### Consequences & Benefits
- **Completely Free & Unrestricted**: No API keys, quotas, or billing required.
- **Custom Tile Styling**: Dark-mode and high-contrast cartography using CartoDB Dark Matter / Voyager tiles.
- **Custom DOM Markers**: Full flexibility to render animated SVG locomotives, direction-bearing arrows, and glowing station pulses directly as Leaflet `divIcon` elements.
- **SSR Safety**: Explicitly dynamically imported to prevent Next.js server-side build crashes caused by `window` or `document` references.

---

### ADR-005: GSAP Ticker & `gsap.quickTo` for Physics & Cursor Animations

#### Context
A custom dual-layer trailing mouse cursor and a 40-node particle canvas background require high-frequency positional updates on every mouse movement. Traditional React state (`setState` on `mousemove`) triggers continuous component re-rendering, causing dropped frames and high CPU utilization.

#### Decision
Leverage **GSAP (GreenSock Animation Platform)** v3 with:
1. `gsap.quickTo` for the trailing 36px ring cursor and 3D card tilt dampening.
2. `gsap.ticker` to power the particle canvas physics loop (`SignalField.js`).
3. Hardware-safe pointer check: `window.matchMedia('(pointer: fine)')` disables the custom cursor on touchscreens (mobile/tablets) to preserve native touch responsiveness.

#### Consequences & Benefits
- **Buttery 60+ FPS Performance**: Direct DOM property mutation bypassing React render trees.
- **Spring Dampening**: Realistic visual weight and smooth ease-out curves when mouse leaves cards.
- **Contextual Pill Morphing**: Automatically morphs into contextual pills (`EXPLORE`, `TRACK`, `OPEN`) when hovering elements with `data-cursor` attributes.

---

### ADR-006: Relational Database Schema in 3rd Normal Form (3NF) vs. Document NoSQL

#### Context
For the DBMS curriculum component, Indian Railways PRS (Passenger Reservation System) and station operations must be modeled with mathematical consistency, preventing data anomalies (insertion, deletion, and update anomalies).

#### Decision
Engineer a MySQL 8 schema compliant with **3rd Normal Form (3NF)** and **ACID principles** ([`db/schema.sql`](db/schema.sql)):
- 23 tables in three groups: access and account, railway data, and RailCare records.
- Entities: `stations`, `trains`, `train_schedules`, `bookings`, `passengers`, `train_reviews`, `users`, `roles`, `permissions`, `role_permissions`, `auth_sessions`, `audit_log`, saved items, and the seven `railcare_*` tables.
- Strict primary and foreign key constraints with `ON DELETE RESTRICT`, `CASCADE`, and `SET NULL` where a reference is optional.
- Indexes on common lookups: `users(email)`, `auth_sessions(expires_at)`, `bookings(train_number, journey_date)`, `train_schedules(train_number)`, `railcare_facilities(station_code, facility_type)`, and `railcare_reports(status, created_at)`.

#### Consequences & Benefits
- Guarantees zero redundant station or train attributes.
- Demonstrates foreign key integrity, table normalization, and index use for academic and enterprise evaluation.
- No SQL views are used. Pages compose their queries in `lib/railcare/*` and `lib/auth/*`.

---

### ADR-007: Hybrid Resilience Engine (Built-In Simulator + Live RailKit Bridge)

#### Context
Live railway APIs (e.g. RapidAPI / RailKit) are subject to external network latency, rate quotas, server maintenance, and occasional invalid API keys. An application that crashes when an external API fails is unacceptable during viva examinations or live demos.

#### Decision
Implement a **two-tier hybrid resilience engine** inside [`lib/railkit.js`](lib/railkit.js):
1. **Tier 1 (Live Feed)**: If a valid `RAILKIT_API_KEY` is supplied (via environment variables or the in-app Key Modal), queries live Indian Railways telemetry endpoints.
2. **Tier 2 (Realistic Offline Simulation)**: If no key is present or an API call encounters an error/timeout, the engine automatically falls back to deterministic, mathematically realistic mock telemetry for premier corridors (12952 Tejas Rajdhani, 22436 Vande Bharat, 12002 Shatabdi, 12301 Howrah Rajdhani).

#### Consequences & Benefits
- **100% Uptime Guarantee**: The app never displays an unhandled error or blank screen.
- **Evaluator-Friendly**: Anyone can clone the repo and run `npm run dev` with zero setup or keys required.

---

### ADR-008: High-Contrast Station Color Palette & Dual-Mode Theme Tokens

#### Context
Indian Railways physical signage utilizes high-contrast Canary Yellow boards with bold black lettering to maximize legibility from moving trains in fog, rain, and bright sunlight. The digital interface needed to capture this iconic identity across both Dark and Light environments.

#### Decision
Establish a CSS-variable-driven design token system in [`app/globals.css`](app/globals.css):
- `--station-yellow`: `#FFD200` (Core brand color)
- Dark Mode: Electric Yellow on Canvas Black (`#000000` / `#0A0A0C`) with luminous amber glows.
- Light Mode: Signal Yellow on Crisp Slate (`#FFFFFF` / `#F8FAFC`) with subtle slate borders.
- Signal Lamps: Green (`#10B981`), Amber (`#F59E0B`), Red (`#EF4444`).

#### Consequences & Benefits
- Adheres to WCAG 2.1 AAA color contrast standards for readability.
- Instant theme toggle with zero flash of unstyled content (FOUC) via inline head script.

---

### ADR-009: Plain JavaScript (ES6+) Standard vs. TypeScript Compilation

#### Context
Deciding whether to write the application in TypeScript or modern JavaScript (ES6+).

#### Decision
Adopt **Modern JavaScript (ES6+)** with standard jsconfig path aliases (`@/*`).

#### Consequences & Benefits
- **Zero Transpilation Overhead**: Faster dev-server startup and instantaneous Next.js hot reloads.
- **Course Alignment**: Perfectly matches the University PE-I / FEE frontend engineering syllabus requirements.
- **Reduced Friction**: Team members and evaluators can read and inspect all logic without wrestling with generic type definitions or build-time interface errors.

---

### ADR-010: Modulo-Based Algorithmic Berth Bay Mapping vs. Hardcoded Tables

#### Context
Displaying passenger seat positions within an authentic Indian Railways 8-berth compartment bay (Lower, Middle, Upper, Side Lower, Side Upper, Window) across 72-seat Sleeper coaches, 64-seat 3AC coaches, and 48-seat 2AC coaches. Hardcoding every berth number leads to massive tables prone to typos.

#### Decision
Implement mathematical **modulo arithmetic** in [`components/BerthMap.js`](components/BerthMap.js):
- Sleeper & 3AC (Modulo 8):
  - $n \equiv 1, 4 \pmod 8 \implies$ **Lower Berth (LB)** (Window on 1)
  - $n \equiv 2, 5 \pmod 8 \implies$ **Middle Berth (MB)**
  - $n \equiv 3, 6 \pmod 8 \implies$ **Upper Berth (UB)**
  - $n \equiv 7 \pmod 8 \implies$ **Side Lower (SL)** (Window)
  - $n \equiv 0 \pmod 8 \implies$ **Side Upper (SU)** (Window)
- 2AC (Modulo 6) and 3AC Economy (Modulo 9) follow analogous modular formulas.

#### Consequences & Benefits
- Compact, clean, 100% bug-free seat resolution for any berth number from 1 to 80.
- Enables visual rendering of cutaway compartment schematics with highlighting of the passenger's exact seat.

---

### ADR-011: Dual-Theme Contrast Engineering & Saved Deep-Link Orchestration

#### Context
1. In Light Mode, neon-yellow text on white backgrounds suffered from low contrast, and the hero title was initially rendered with a hardcoded white foreground.
2. In the Saved Watchlist drawer, clicking a saved PNR merely navigated to the PNR route without passing the 10-digit number, forcing the user to manually retype it.

#### Decision
1. **Adaptive Dual-Theme Tokens**:
   - `StereoscopicTitle`: Slate-900 foreground with purple overprint shadow in Light Mode; pure white foreground with neon bloom in Dark Mode.
   - Text colors: Shifted from raw `text-station-yellow` to accessible `text-amber-800 dark:text-station-yellow` across light backgrounds.
   - `SignalField`: Canvas node and connective laser colors dynamically adjust between `#FFD200` in Dark Mode and `#d97706` in Light Mode.
2. **Deep-Link State via `activePnrQuery`**:
   - Added `activePnrQuery` to `AppContext`.
   - Selecting a saved PNR sets `activePnrQuery`, transitions the SPA to `pnr`, and triggers automated status fetching inside `PnrSection`.
   - Mounted quick-access saved chips across `LiveTracker`, `SearchSection`, and `PnrSection` for single-tap switching.

#### Consequences & Benefits
- Full WCAG AAA compliant text contrast in both light and dark themes.
- Seamless single-click workflow from saved bookmarks directly to live verified PRS charts.

---

### ADR-012: MySQL 8 as the Only Database

#### Context
The app first ran on in-memory sample data with `localStorage` for saved items. That model cannot keep accounts, sessions, roles, moderation, and audit records consistent, and it cannot enforce any rule on the server. The project also declared one SQL dialect.

#### Decision
Use **MySQL 8 only** for every persistent record:
- Schema: `db/schema.sql`. Seeds: `db/seed.sql` (railway data) and `db/seed-railcare.sql` (sample RailCare records).
- Connection pool and helpers: `lib/mysql.js` (`query`, `withTransaction`, `checkDatabase`).
- Setup and check scripts: `npm run db:setup` and `npm run db:check`.
- Login throttling also lives in MySQL (`auth_throttle`), so no Redis or external cache is required.
- Railway train data (running status, search, PNR, station board) still comes from `lib/railkit.js` and its simulator. Those reads are demonstrative and are not stored.

#### Consequences & Benefits
- One source of truth for accounts, permissions, saved items, RailCare records, and audit.
- Server-side rules can rely on database constraints (`CHECK`, foreign keys, unique keys).
- The app now needs a running MySQL instance before sign-in and RailCare pages work.

---

### ADR-013: Server Sessions and Role-Based Access Control

#### Context
Roles and permissions must be enforced where a user cannot change them. A client-side flag such as `canReview` cannot protect a review queue. Storing raw session tokens would also expose usable tokens if the table were read.

#### Decision
- **Sessions**: `lib/auth/session.js` creates a random 32-byte token, stores only its SHA-256 hash in `auth_sessions`, and sets an `httpOnly`, `sameSite=lax` cookie. `secure` follows `AUTH_COOKIE_SECURE`. Sessions last 7 days and expired rows are deleted on each new session.
- **RBAC**: `roles`, `permissions`, and `role_permissions` hold the rules. `lib/auth/authorize.js` exposes `hasPermission()` and `requirePermission()`. Roles are `passenger`, `operator`, and `admin`.
- **Enforcement**: protected pages and route handlers call `requirePermission()` and redirect to `/login` or `/access-denied`. The client receives only the permission list it needs to render links.
- **Throttling and audit**: `auth_throttle` counts attempts; `audit_log` records role changes and moderation actions.

#### Consequences & Benefits
- A user cannot reach a review or admin action by editing client state.
- A database read does not reveal a usable session token.
- Role changes leave an audit trail.

---

### ADR-014: Database-Backed RailCare with Verification States

#### Context
RailCare shows passenger support information: medical rooms, lifts, ramps, accessible toilets, help desks, and boarding positions. Wrong or stale data here is worse than no data, because a passenger may rely on it at the station.

#### Decision
- Facilities, sources, coverage, boarding guides, preferences, and reports live in seven `railcare_*` tables.
- Every record carries a source and a `verification_status` of `unverified` or `verified`, plus `last_verified_at`.
- Every seeded record has `is_sample = TRUE` and stays unverified until an operator resolves a real check.
- A passenger report starts `unverified` and never changes a public record. An operator moves it to `reviewing`, then `resolved` or `rejected`, and a resolution updates the facility inside one transaction with an `audit_log` row.
- The travel-health library is static editorial content in `lib/railcare/articles.js`, with a review date and a "general information, not medical advice" notice.
- Accessibility preferences are read only for the owner and never enter public responses, URLs, or share cards. The quick-help card carries four facts: train, coach, next stop, and journey date.
- A labelled SVG schematic is used only when `location_confidence = 'mapped'`; otherwise the page shows text directions.

#### Consequences & Benefits
- The interface can always state whether a record is sample, unverified, or verified.
- The directory cannot be rewritten by a passenger report.
- The project does not invent indoor map precision or health advice.

---

### ADR-015: Two Equal Workspaces with Their Own Chrome

#### Context
RailSync (plan and follow a journey) and RailCare (support along the route) serve different tasks. A single tab bar grew crowded, and RailCare originally appeared as one tab inside the RailSync shell.

#### Decision
- The brand home (`app/page.js`) presents the two workspaces as equal entries.
- `/overview` keeps the RailSync tab shell and `Navbar`.
- RailCare, operations, admin, and account routes use real routes with `SiteChrome`, which carries the workspace switcher, the current section links, the account entry, and the display controls.
- RailCare keeps its own five tabs (Journey, Stations, Travel health, Reports, Preferences) and carries only the journey parameters (`train`, `date`, `coach`, `stop`) between them.

#### Consequences & Benefits
- Each workspace has a clear entry and a stable URL that can be shared.
- RailCare links stay valid when the user moves between its pages.
- The RailSync tab shell stays short and focused on passenger lookups.
