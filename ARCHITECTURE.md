# RailSync 🚂 — System Architecture & Engineering Blueprint

RailSync is a full-stack Indian Railways telemetry, PRS passenger reservation, and route intelligence platform, with the RailCare passenger-support workspace. This document outlines the architecture, component hierarchy, data pipelines, state topology, authentication model, and the MySQL schema.

---

## 1. High-Level Architectural Topology

```mermaid
flowchart TD
    subgraph Client["Client Browser (React 19 / Next.js 16)"]
        UI["UI Layer (Tailwind CSS + CSS Design Tokens)"]
        Physics["Motion & Physics (GSAP Ticker + quickTo + 3D Tilt)"]
        Audio["Hardware APIs (Web Audio Oscillator + Web Speech)"]

        subgraph StateManagement["State Orchestration"]
            URL["URL Query State (?tab, ?train, ?date, ?coach)"]
            Auth["AuthProvider (session user, permissions)"]
            Ctx["AppContext (Watchlist, Toasts, Drawer, Language)"]
            ZusCart["Zustand useCartStore (Cart, Fare Engine, Coupons)"]
            ZusDash["Zustand useDashboardStore (Zonal KPIs, Caution Orders)"]
            Local["Component Local State (useState, useRef)"]
        end
    end

    subgraph Server["Next.js App Router (Route Handlers and Server Components)"]
        APIProviders["/api/live, /api/pnr, /api/search, /api/station-board, /api/stations, /api/config"]
        APIAuth["/api/auth/*, /api/account/*"]
        APIRailCare["/api/railcare/*, /api/operations/railcare/*"]
        APIAdmin["/api/admin/*"]
        SSR["Server Components (/railcare, /operations, /admin, /account)"]
    end

    subgraph Domain["Domain Layer"]
        AuthLib["lib/auth/* (passwords, sessions, permissions, throttle, audit)"]
        RailCareLib["lib/railcare/* (journey, facilities, coverage, reports, admin, articles)"]
        RailKit["lib/railkit.js (Hybrid Data Provider)"]
        Sim["Built-In Realistic Corridor Simulator"]
        ExtAPI["Live RapidAPI / RailKit IRCTC Feeds"]
        StationDB["lib/stations-data.js (Station Master Index)"]
    end

    SQLDB[("MySQL 8 (db/schema.sql — 23 tables)")]

    UI --> StateManagement
    UI --> Physics
    UI --> Audio
    StateManagement --> Server
    Server --> AuthLib
    Server --> RailCareLib
    Server --> RailKit
    RailKit -->|API Key Present| ExtAPI
    RailKit -->|Fallback / No Key| Sim
    Server --> StationDB
    AuthLib --> SQLDB
    RailCareLib --> SQLDB
    Server -.->|Passenger data tables only| SQLDB
```

Railway train data (running status, search, PNR, station board) comes from `lib/railkit.js` and the built-in simulator. Accounts, sessions, saved items, audit records, and every RailCare record come from MySQL with no in-memory fallback.

---

## 2. Layer-by-Layer Architectural Breakdown

### Layer 1: Presentation & Design System
- **Framework**: React 19 with Next.js 16 App Router.
- **Styling**: Tailwind CSS utility classes plus custom railway CSS design tokens in `app/globals.css`, `app/signal.css`, and `app/railcare.css`.
- **Theme Tokens**: dual-mode tokens via CSS variables (`--station-yellow`, `--signal-green`, `--signal-amber`, `--signal-red`, `--bg-canvas`, `--bg-surface`, `--border-main`).
- **Typography**: `Plus Jakarta Sans` for headings and body copy; `JetBrains Mono` for telemetry HUDs, train numbers, station codes, and PRS chart text. Both are loaded through `next/font/google` in `app/layout.js`.
- **Workspaces**: the brand home (`app/page.js`) presents RailSync (`/overview`) and RailCare (`/railcare`) as equal workspaces. `components/SiteChrome.js` provides the shared chrome for the RailCare, operations, admin, and account routes; `components/Navbar.js` serves the `/overview` workspace.

### Layer 2: Interactive Motion & Physics Layer
- **`CustomCursor.js`**: dual-layer pointer (instant dot + trailing ring) via `gsap.quickTo`, magnetic snapping, and contextual cursor pills; disabled on touch screens.
- **`SignalField.js`**: HTML5 canvas particle mesh on `gsap.ticker` that suspends when the tab is hidden.
- **`useTiltCard.js`**: maps cursor offsets to `rotateX` / `rotateY` under `perspective: 1000px`.
- **`StereoscopicTitle.js`, `LayeredLogo.js`, `RandomLogoArrival.js`**: kinetic display typography, layered brandmarks, and trajectory entry for the locomotive logo.
- **`RailwayScene3D.js`, `Spatial3DEngine.js`, `TrainCoach3D.js`, `GuardTailboard3D.js`**: Three.js scenes. The `data-rail-3d` attribute and the `railsync_3d` local storage key switch between 3D and flat modes.
- **Reduced motion**: entrance and route animations are removed when the user prefers reduced motion.

### Layer 3: Application State Management Topology
State has five tiers:

1. **URL State**: query parameters drive navigation and deep links (`?tab=live&train=12952`, `/railcare?train=12952&date=12-12-2026&coach=B2`). `popstate` listeners restore browser back and forward.
2. **Auth Context (`components/AuthProvider.js`)**: loads the session from `/api/auth/session`, exposes `user`, `loading`, `refresh`, and `signOut`. The server `user` object carries `userId`, `role`, and `permissions`.
3. **Global App Context (`context/AppContext.js`)**: watchlist, saved PNRs, active PNR query, toasts, emergency drawer, and language.
4. **Zustand Domain Stores (`store/`)**: `useCartStore.js` (cart, fare calculations, coupons, `persist` to `localStorage`) and `useDashboardStore.js` (operational KPIs, zonal filters, caution orders).
5. **Local Component State**: form inputs, open dropdowns, and animation references.

### Layer 4: Client-Side Native Hardware Web APIs
- **Web Audio API (`lib/audio-chime.js`)**: oscillator synthesis of the 4-tone station chime (G4 → C5 → D5 → G5) with exponential gain decay.
- **Web Speech API**: Hindi and English public-address announcements through `window.speechSynthesis`.

### Layer 5: Server Route Handlers and Server Components (`app/`)
All RailCare, operations, admin, and account pages are server components (`export const dynamic = 'force-dynamic'`) that read the session and query MySQL directly. The client only calls route handlers for mutations and for passenger tools.

| Group | Routes |
|---|---|
| Railway tools | `GET /api/live`, `GET /api/pnr`, `GET /api/search`, `GET /api/station-board`, `GET /api/stations`, `GET /api/config` |
| Auth | `POST /api/auth/register`, `POST /api/auth/login`, `POST /api/auth/logout`, `GET /api/auth/session` |
| Account | `GET/POST/DELETE /api/account/saved-trains`, `GET/POST/DELETE /api/account/saved-pnrs` |
| RailCare public | `GET /api/railcare/journeys`, `GET /api/railcare/stations`, `GET /api/railcare/stations/[code]`, `GET /api/railcare/facilities` |
| RailCare signed in | `GET/PUT /api/railcare/preferences`, `POST /api/railcare/reports`, `GET /api/railcare/reports/mine` |
| Operator | `GET /api/operations/railcare/reports`, `GET/PATCH /api/operations/railcare/reports/[id]` |
| Admin | `/api/admin/users`, `/api/admin/users/[id]/role`, `/api/admin/audit`, `/api/admin/railcare/facilities[/id]`, `/api/admin/railcare/sources[/id]`, `/api/admin/railcare/coverage[/station]`, `/api/admin/railcare/reports` |

### Layer 6: Authentication and Authorization (`lib/auth/*`)
- **Passwords**: `lib/auth/password.js` hashes with bcrypt (`bcryptjs`).
- **Sessions**: `lib/auth/session.js` creates a 32-byte random token, stores its SHA-256 hash in `auth_sessions`, and sets an `httpOnly`, `sameSite=lax` cookie named `railsync_session`. The cookie is `secure` when `AUTH_COOKIE_SECURE=true`. Sessions expire after 7 days; expired rows are deleted on each new session.
- **Permissions**: `lib/auth/authorize.js` defines `PERMISSIONS` and exposes `hasPermission(user, permission)` and `requirePermission(user, permission, nextPath)`. Denied users go to `/access-denied`. Roles are `passenger`, `operator`, and `admin`; each role maps to permissions in `role_permissions`.
- **Throttling**: `lib/auth/throttle.js` and `lib/rate-limit.js` count attempts in `auth_throttle` and the in-process limiter. No Redis is used.
- **Audit**: `lib/auth/audit.js` writes append-only rows to `audit_log` for role changes, RailCare admin changes, and report reviews.

### Layer 7: RailCare Domain (`lib/railcare/*`)
- `journey.js` builds the journey from `lib/railkit.js` train data: route stops, coach, next stop, and date.
- `facilities.js` reads facilities, tags, boarding guides, and station coverage; `getStationSupport()` assembles one station page.
- `coverage.js` maps facilities to needs (`medical`, `help`, `step_free`, `accessible_toilet`, `wheelchair`) and reports gaps.
- `access.js` matches a signed-in user's preferences against public facility tags. The match runs on the server for the owner only.
- `reports.js` creates reports, lists a user's reports, and runs the operator queue (`unverified → reviewing → resolved / rejected`).
- `admin.js` manages facilities, sources, coverage, moderation, and RailCare audit.
- `articles.js` holds the reviewed travel-health library. Articles are static editorial content, not database rows.
- `share-card.js` builds the quick-help card from exactly four journey facts: train, coach, next stop, and journey date.

### Layer 8: Data Provider & Telemetry Engine (`lib/railkit.js`)
- **Two-tier hybrid bridge**: a valid `RAILKIT_API_KEY` routes requests to the upstream provider; no key or an upstream failure falls back to the internal corridor simulator.
- **Circuit breaker**: upstream failures produce simulated responses instead of unhandled exceptions or endless loading.

---

## 3. Data Pipelines & Sequence Diagrams

### 3.1 Live Train Telemetry Sequence

```mermaid
sequenceDiagram
    autonumber
    actor User as Passenger / Controller
    participant UI as LiveTracker.js
    participant Route as Next.js API (/api/live)
    participant Engine as lib/railkit.js
    participant Leaflet as TrackMap.js (GIS)

    User->>UI: Enter 5-digit train number (e.g. 12952)
    UI->>Route: GET /api/live?train=12952&date=today
    Route->>Engine: trackTrainLive("12952", "today")
    alt Upstream API key available
        Engine->>Engine: Query RapidAPI / RailKit live endpoint
    else Fallback simulation mode
        Engine->>Engine: Generate corridor telemetry
    end
    Engine-->>Route: JSON (train metadata, lat/lng, halts, speed, delay)
    Route-->>UI: 200 OK
    UI->>Leaflet: Update locomotive marker and polyline
    UI->>UI: Evaluate 3-aspect signal and render the HUD
```

### 3.2 Sign-in and Session Sequence

```mermaid
sequenceDiagram
    autonumber
    actor User
    participant Form as LoginForm.js
    participant Auth as /api/auth/login
    participant Lib as lib/auth/*
    participant DB as MySQL

    User->>Form: Submit email and password
    Form->>Auth: POST /api/auth/login
    Auth->>Lib: Check throttle bucket
    Lib->>DB: Read auth_throttle row
    Auth->>DB: SELECT user, role, permissions by email
    Auth->>Lib: Compare password hash (bcrypt)
    alt Valid credentials
        Auth->>Lib: createSession(userId)
        Lib->>DB: INSERT auth_sessions (token hash, expiry)
        Auth-->>Form: Set railsync_session cookie, 200 OK
        Form->>Form: refresh() then redirect to ?next
    else Invalid credentials or throttled
        Auth->>DB: Increment throttle count, write audit event
        Auth-->>Form: 401 / 429 with a message
    end
```

### 3.3 RailCare Report Sequence

```mermaid
sequenceDiagram
    autonumber
    actor Passenger
    actor Operator
    participant UI as /railcare/reports/new
    participant API as /api/railcare/reports
    participant DB as MySQL
    participant Queue as /operations/railcare

    Passenger->>UI: Submit a facility report
    UI->>API: POST (facility id or type, station, details)
    API->>DB: INSERT railcare_reports (status = unverified)
    API-->>UI: 201 with receipt (Unverified · RC-...)
    Operator->>Queue: Open the review queue
    Queue->>DB: SELECT reports WHERE status = unverified
    Operator->>Queue: Start review, then resolve with a facility update
    Queue->>DB: UPDATE report status, UPDATE facility status and verified_by
    Queue->>DB: INSERT audit_log event
    Note over DB: The public station page shows VERIFIED only after this step
```

---

## 4. Database Architecture (MySQL 8)

The schema in [`db/schema.sql`](db/schema.sql) is MySQL 8 only and uses InnoDB with `utf8mb4`. It has 23 tables in three groups.

### 4.1 Access and account tables

| Table | Purpose |
|---|---|
| `roles` | `passenger`, `operator`, `admin` with a rank |
| `permissions` | Permission slugs such as `railcare.reports.review` |
| `role_permissions` | Join table between roles and permissions |
| `users` | Account, bcrypt password hash, role |
| `auth_sessions` | Hashed session tokens with expiry, IP hash, user agent |
| `auth_throttle` | Login attempt buckets (MySQL-backed, no Redis) |
| `audit_log` | Append-only admin and moderation events |
| `user_saved_trains`, `user_saved_pnrs` | Saved items per user |

### 4.2 Railway tables

| Table | Purpose |
|---|---|
| `stations` | Station code, name, state, zone, coordinates |
| `trains` | Train number, name, type, endpoints, distance, days of run |
| `train_schedules` | Ordered stops, times, distance, platform |
| `bookings` | PNR, journey date, class, quota, fare breakdown, status |
| `passengers` | Passenger rows per PNR with coach and berth |
| `train_reviews` | Delay, cleanliness, punctuality, and food ratings |
| `schema_migrations` | Applied migration ledger |

### 4.3 RailCare tables

| Table | Purpose |
|---|---|
| `railcare_sources` | Source record per facility and guide, with `is_sample` |
| `railcare_facilities` | Facility type, status, directions, hours, map position, verification |
| `railcare_facility_tags` | Access tags such as `step_free` or `hearing_support` |
| `railcare_preferences` | One accessibility preference row per user |
| `railcare_reports` | Passenger reports with status and review fields |
| `railcare_station_coverage` | Coverage status per station |
| `railcare_boarding_guides` | Coach boarding position per train and station |

### 4.4 Normalization Notes

- Repeating groups are separated into child tables: `passengers` (per PNR), `train_schedules` (per stop), `railcare_facility_tags` (per tag), and `role_permissions`.
- Non-key attributes depend only on their table key. For example, `station_name` and `railway_zone` live in `stations` only.
- Foreign keys use `ON DELETE RESTRICT` for railway reference data, `CASCADE` for owned children such as tags, and `SET NULL` for optional actors such as `verified_by` and `reviewed_by`.
- `CHECK` constraints limit facility types, statuses, verification states, coverage states, report types, and map coordinates.

### 4.5 Data Honesty Rules

- Every seeded RailCare row is `is_sample = TRUE` and `verification_status = 'unverified'` with `last_verified_at = NULL`.
- A report never changes a public record. Only an operator resolution updates the facility and writes the audit event.
- Preferences are read only for the signed-in owner and never appear in public API responses or shared cards.

---

## 5. Security, Caching & Resilience Model

- **API key sequestration**: `RAILKIT_API_KEY` and all `MYSQL_*` values stay on the server. The browser never receives them; `/api/config` reports provider state only.
- **Session security**: hashed tokens, `httpOnly` and `sameSite=lax` cookies, 7-day expiry, and server-side permission checks on every protected page and route handler.
- **Login throttling**: MySQL-backed attempt buckets plus an in-process limiter. No external cache is required.
- **Security headers**: `next.config.js` sets Content-Security-Policy, `X-Frame-Options: DENY`, `nosniff`, `Referrer-Policy`, `Permissions-Policy`, and `Cross-Origin-Opener-Policy`.
- **Input validation**: train numbers `/^\d{5}$/`, PNR `/^\d{10}$/`, station codes uppercase alphanumeric. RailCare input is validated in `lib/railcare/validation.js`.
- **Resilient circuit breaker**: an upstream failure produces a simulated response, not a crash.
- **Station index**: `lib/stations-data.js` is pre-indexed in memory for fast code lookups and prefix search.
