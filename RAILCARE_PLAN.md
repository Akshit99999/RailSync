# RailCare — Implementation Plan

**Status:** implemented. This page is kept as the build record.
**Product line:** a journey-aware passenger-support hub connecting health, accessibility, and station assistance to the route and coach a passenger is using.

## Delivered outcome

The plan was built. Current state of the codebase:

- `/railcare` is a server-rendered journey desk with route support, stop support, a checklist, boarding guidance, a quick-help card, and report entry points.
- The seven `railcare_*` tables exist in `db/schema.sql` and are seeded by `db/seed-railcare.sql`. Every seeded row is `is_sample = TRUE` and unverified.
- Access is enforced on the server with `lib/auth/authorize.js`: public browsing, `railcare.preferences.manage` for preferences, `railcare.reports.review` for the operator queue, and `railcare.facilities.manage` for administration.
- The operator queue is `/operations/railcare`; administration is `/admin/railcare` with Overview, Facilities, Sources, Coverage, Moderation, and Audit tabs.
- The demo account script is `scripts/demo-accounts.mjs` (`npm run db:demo`), not `scripts/db-demo.mjs`.
- The travel-health library ships with reviewed static articles in `lib/railcare/articles.js`.
- RailCare is its own workspace with five tabs (Journey, Stations, Travel health, Reports, Preferences) and shared chrome in `components/SiteChrome.js`.

Differences from the plan below: the operator queue is a single page with a report detail panel rather than a separate detail route, and RailCare administration lives in tabs on one page instead of separate admin routes.

---

## 1. Where RailSync is today

RailCare already exists at `/railcare`, but it is a static demonstration:

- `components/RailCareDesk.js` hardcodes 6 facilities and 5 route stops.
- “Report an issue” only flips local React state and prints a fake reference (`RC-204`).
- `canReview` only changes a line of text; nothing is checked on the server.
- There are no preferences, no station directory, no station detail route, no operator queue, no admin records, and no audit entries for RailCare actions.
- The legacy `Navbar` lists RailCare, but `/overview` never renders the `railcare` tab. The newer `SiteChrome` does not link to RailCare at all.

What can be reused:

- MySQL + `lib/mysql.js`, including `withTransaction`.
- Server sessions and RBAC in `lib/auth/*` (`roles`, `permissions`, `role_permissions`, `requirePermission`, `hasPermission`).
- Append-only `audit_log` and `writeAuditEvent`.
- Route/train data from `lib/railkit.js` (`trackTrainLive`, `DEMO_TRAINS`, `rakeComposition`, and the existing `source: 'simulator' | 'railkit-live'` field).
- Station master data in `lib/stations-data.js`.
- The Signal Room tokens and shared classes in `app/signal.css` (`site-page`, `sr-shell`, `sr-label`, `rail-btn-secondary`, `admin-table`, `--station-yellow`, `--signal-*`).
- The existing emergency drawer pattern in `components/EmergencyDrawer.js` and `AppContext`.

The plan replaces the static page with a real, database-backed feature and keeps the existing visual language.

---

## 2. Product decisions locked for this build

| Decision | Choice | Why |
|---|---|---|
| Public vs signed-in | Browsing journey support, station details, directory, and health library is public. Saving preferences and submitting reports require sign-in. | Matches the requirement and keeps the demo easy to start. |
| Source of truth | MySQL for facilities, sources, coverage, preferences, reports, boarding guides, and audit. Static module for the reviewed health library. | Management, moderation, and audit need a database. Health articles are editorial content, not operational records. |
| Operator scope | Operators can review reports, verify a facility, and update availability/hours/notes. Admins can create, edit, archive, assign sources, manage coverage, and view all moderation/audit history. | “According to their permissions” without letting operators rewrite the directory. |
| Station map | A labelled SVG station schematic when `location_confidence = 'mapped'`; otherwise text directions. No Leaflet indoor map. | Facilities rarely have reliable indoor coordinates. A schematic avoids inventing precision. |
| Personalisation | Preferences are fetched only by the signed-in owner and matched in the browser against public facility tags. | Preferences never enter public API responses, URLs, or shared cards. |
| Quick-help card | Client-generated text with exactly four journey facts: train, coach, next stop, journey date. No name, PNR, seat, preferences, or health data. No server copy is stored. | Intentional sharing only, minimum disclosure. |
| Health library | 5–6 reviewed static articles with a review date and a clear “general information, not medical advice” notice. No diagnosis, symptom checker, dosage, or treatment advice. | Safe scope and honest review metadata. |
| Sample data | Every seeded facility/guide is `is_sample = 1`, `verification_status = 'unverified'`, and `last_verified_at = NULL`. The UI says “sample” and “not verified” until an operator actually verifies a record. | Never imply verification or a sent report unless it happened. |
| Report statuses | `unverified → reviewing → resolved / rejected`. New reports always start `unverified`. | Clear moderation lifecycle. |
| Missing facility | A report can be “missing” for a station without a facility row; it carries the requested facility type. Other report types require an existing facility. | Supports coverage gaps honestly. |
| Demo accounts | Optional `scripts/db-demo.mjs` creates passenger/operator/admin demo accounts from an env-supplied password. | Competition demo needs all three roles without sharing a real password. |

---

## 3. Information architecture

| Route | Access | Purpose |
|---|---|---|
| `/railcare` | Public | Journey desk: select train/date/coach, route support ribbon, selected-stop support, checklist, boarding guidance, quick-help card, report entry point. |
| `/railcare/stations/[code]` | Public | Station detail: facilities by zone/platform, availability, hours, directions, source, freshness, schematic or text fallback, coverage gaps. |
| `/railcare/directory` | Public | Searchable/filterable facility directory with shareable query params. |
| `/railcare/health` | Public | Reviewed general travel-health library. |
| `/railcare/health/[slug]` | Public | Article detail, disclaimer, review date. |
| `/railcare/preferences` | Signed in (`railcare.preferences.manage`) | Accessibility preferences. |
| `/operations/railcare` | `railcare.reports.review` | Operator review queue, report detail, availability update, verification action. |
| `/admin/railcare` | `railcare.facilities.manage` (+ `admin.audit.read` for history) | Facilities, sources, coverage, moderation history, audit. |
| `/admin/audit?scope=railcare` | `admin.audit.read` | Existing audit page filtered to RailCare actions. |

Small additions to existing surfaces:

- `SiteChrome`: public **RailCare** link; **Care review** link for users with `railcare.reports.review`; **RailCare admin** link for admins; mount `EmergencyDrawer` once; add a persistent `139 Help` button.
- `Navbar` (legacy `/overview`): turn the dead RailCare tab into a link to `/railcare`.
- `/operations`: link to the review queue with the count of unverified reports.
- `/admin/users`: link to `/admin/railcare`.
- `/account`: link to accessibility preferences and “My reports” (optional small section).

---

## 4. Screen-by-screen UX

Use the existing station-board/timetable grammar: thin rules, compact rows, mono codes, one glass work surface per screen, and a raised detail panel. Do not build a card grid or a separate healthcare app.

### 4.1 RailCare journey desk (`/railcare`)

Server-rendered initial state from URL:

```
/railcare?train=12952&date=12-12-2026&coach=B2&stop=BRC
```

Sections, top to bottom:

1. **Page head** — `RailCare`, one-line purpose, and two source lines:
   - `Route: {sample simulator | provider}` (from `trackTrainLive`’s `source`)
   - `Facility directory: sample records · not verified` (from the facility data)
2. **Journey selector** — sample train select + 5-digit train input, date (`DD-MM-YYYY`, default today), coach select from the rake composition, `Show support` action. A native form is sufficient; the URL is the state.
3. **Route support ribbon** — one stop per column on desktop, horizontal scroll on mobile:
   - station code, name, scheduled time, platform
   - support counts by category: medical / accessibility / assistance
   - a small coverage state: `All 5 listed`, `3 of 5 listed`, `No listings`
   - selected stop highlighted with the saffron route accent, not a loud card.
4. **Two-column working area**
   - Left (wide): selected stop’s **support panel** (reuse the station detail component).
   - Right (narrow): **journey tools**
     - coach-aware boarding guidance
     - journey support checklist
     - quick-help card
     - “Report a facility issue”
     - emergency/staff-help block.
5. **Gap callout** — directly under the ribbon or selected stop, e.g. “No accessible toilet is listed at Ratlam Jn. This is a coverage gap, not confirmation that none exists.”

Every facility row shows type, platform/zone, directions, availability, hours (or “Hours not listed”), source, and last-verified state. Sample and unverified labels sit with the row, not only in the footer.

### 4.2 Station detail (`/railcare/stations/[code]`)

- Header: station name, mono code, zone, platform count/list where known, and coverage state.
- **Coverage summary**: which of the 5 minimum needs are listed, partial, or missing. Missing means “no listing”, not “not available”.
- **Facilities grouped by zone**: Concourse, Entrance, Platform N, Other. Each group is a hairline table/list, not a card.
- **Facility detail row**:
  - type + name
  - status label and dot
  - platform/zone + text directions
  - opening hours or “Hours not listed”
  - source name + sample flag
  - “Last verified …” only if a real verification exists; otherwise “Not verified”.
  - accessibility tags (step-free, lift, accessible toilet, hearing support, visual support, staffed help, medical).
- **Station schematic**:
  - if at least one facility has `location_confidence = 'mapped'`, render a simple SVG: concourse band, platform bars, markers for facilities, legend.
  - label it `Schematic · sample positions · not to scale` while the underlying records are sample.
  - always render the text directions list below/next to it as the accessible equivalent.
  - if no mapped facilities: “No reliable location data for this station. Use the directions listed with each facility.”
- **Boarding guidance block** for the selected train/coach, if the URL includes `train`.
- **Source/freshness footer**: source names, record count, and the distinction between route source and facility source.

Deep-linkable and public; unknown station code → `notFound()`.

### 4.3 Directory (`/railcare/directory`)

Two views under one route, selected with `view=facilities|stations`:

**Facilities view (default)**

- Native GET form (works without JS) with:
  - text search
  - station code/name
  - facility type
  - platform
  - accessibility need
  - availability status
- Results as a compact table on desktop, stacked rows on mobile. Each row links to the station detail and shows source/freshness.
- URL query params are the filter state, so a filtered view can be shared.
- Empty state distinguishes:
  - “No facilities match these filters.”
  - “This station has no RailCare listings yet.” with a link to report a missing facility.
- Pagination via `page` param (25 rows).

**Stations view (`?view=stations`)**

- Searchable station list: code, name, zone, active facility count, listed coverage (`5 of 5`, `3 of 5`, `No listings`), and last update.
- Each row links to `/railcare/stations/[code]`.
- This is the “station directory” entry point; the facilities view is the service-level directory.

### 4.4 Preferences (`/railcare/preferences`)

- Signed-in only; signed-out visitors are redirected to `/login?next=/railcare/preferences`.
- Checkboxes:
  - step-free access
  - lift availability
  - wheelchair assistance
  - hearing support
  - visual support
  - extra boarding time (`None / 15 / 30 / 45 minutes`)
- Copy: “Saved to your account. These preferences are private. They are not shown on public pages or shared unless you explicitly include them in a report.”
- Save via `PUT /api/railcare/preferences`; show `Saved` only after a successful response.
- On the journey desk, matching facilities get a small `For you` marker and the route ribbon shows “N matches your preferences”. Preferences never hide other facilities.

### 4.5 Checklist, boarding guidance, quick-help card

**Journey checklist** (client-only, `localStorage` keyed by train + date):

- Always: confirm platform/stop; save the station help desk contact; keep medicines in hand luggage (plain reminder).
- If step-free/lift: confirm the step-free route and lift at the boarding station.
- If wheelchair: request assistance with the station/railway helpline before travel.
- If extra boarding time: arrive earlier by the selected number of minutes.
- If hearing: ask staff about visual announcements/assistance.
- If visual: ask staff for guided assistance.
- Always: share the quick-help card with a trusted contact if wanted.

Show “Saved on this device only” and a progress line (`3 of 6 ready`). No claim that assistance has been booked.

**Boarding guidance**:

- Coach selector uses passenger coaches from `rakeComposition` (e.g. `B2`).
- Look up `railcare_boarding_guides` by `(train_number, station_code, coach_code)`.
- If found and unverified: show platform, board-from note, walking note, accessible entrance, assistance point, and `Sample guidance · not verified`.
- If found and verified: show `Verified by operator · <date>`.
- If not found: “No verified coach-position guidance for this coach at this stop. Ask station staff or use the help desk.”
- Never infer a coach position from the rake array; the guide is the only source.

**Quick-help card** (modal):

```
RailCare journey card
Train: 12952 Tejas Rajdhani Express
Coach: B2
Next stop: Vadodara Jn (BRC) · 03:55
Date: 12 Dec 2026
```

- UI explicitly lists: “Only these four details are included. Nothing is sent until you choose to share.”
- `Share` uses `navigator.share` when available; otherwise `Copy`.
- Toast says `Copied to clipboard` or `Shared from your device` only after the action succeeds. Never “Sent to contact” or “Notified railway staff”.
- No persistence server-side.

### 4.6 Emergency contacts + health library

- `SiteChrome` gets a visible `139 Help` button and mounts `EmergencyDrawer` once. The legacy navbar keeps its existing button.
- RailCare has an always-visible “Urgent help” block:
  - railway staff / station help desk first
  - RailMadad `139`
  - medical emergency `108`
  - national emergency `112`
  - RPF `182`
  - `tel:` links and copy actions.
- Share one `lib/railcare/helplines.js` module between the drawer and RailCare so guidance stays consistent.
- Health library: 5–6 articles, each with `reviewedAt` and a plain-language review note. Disclaimer on list and detail:
  > General travel-health information only. This is not medical advice, diagnosis, or a substitute for professional care. In an emergency, contact railway staff or emergency services.
- No symptom checker, dosage guidance, or “you may have…” language.

### 4.7 Facility report flow

Entry points: facility row (`Report an issue`), station gap callout (`Report a missing facility`), directory empty state.

Form:

- Station (prefilled, read-only if entry point is a facility/station)
- Facility (prefilled for unavailable/incorrect; optional for missing)
- Report type: missing / unavailable / incorrectly described / other
- Requested facility type when “missing”
- Details (10–1000 chars) with guidance: what you saw, when, and where
- Checkbox: “Include my saved accessibility preferences in this report” (unchecked by default, only shown to signed-in users)
- Submit

Signed-out behavior:

- Show “Sign in to submit a report” with `next=/railcare?...`; do not accept the form anonymously.
- After sign-in, return to RailCare; the entry point is still available.

After submit:

- Only on HTTP 201: `Report received · Unverified · Reference RC-XXXX · Pending operator review`.
- Copy: “A report is not a verification and is not sent to railway staff by this demo.”
- Show “What happens next: an operator checks the report and may update the facility record.”
- Signed-in users can see their report statuses in a small “My reports” list (optional but recommended).

### 4.8 Operator review queue (`/operations/railcare`)

- Server-protected page; permission `railcare.reports.review`.
- Tabs/filters: `Unverified`, `Reviewing`, `Resolved`, `Rejected`, `All`; station and report type filters.
- Queue rows: reference, station, report type, facility/requested type, submitted time, status, reporter’s shared-preferences indicator.
- Detail panel:
  - report details and context
  - facility record summary with source/freshness
  - `Shared preferences` block only when `share_preferences = 1`; otherwise “Passenger did not share preferences.”
  - Actions:
    - `Start review` (`unverified → reviewing`)
    - `Resolve` with note + optional facility update (status `available/limited/unavailable`, availability note, opening hours)
    - `Reject` with note (no facility change)
  - On resolve with a facility update, set `verification_status = 'verified'`, `last_verified_at = NOW()`, `verified_by = actor`, and audit the change.
  - If the report is resolved without a facility update, say “Facility record unchanged” and leave verification state alone.
- Concurrency: conditional `UPDATE ... WHERE status IN ('unverified','reviewing')`; if 0 rows, return 409 “This report was already reviewed.”
- All writes are transactional with the audit insert.

Operators can also update facility availability/hours/notes directly from the queue context, with the same verification and audit rules.

### 4.9 Admin (`/admin/railcare`)

Tabs:

1. **Overview** — facilities, covered/partial/uncovered stations, unverified reports, stale records (no verification in 180 days), recent audit.
2. **Facilities** — search/filter table; create/edit drawer with every field, tags, source, map fields, sample flag, active flag; archive (soft delete). Editing any row writes an audit event.
3. **Sources** — create/edit/archive sources; cannot archive a source still used by an active facility.
4. **Coverage** — per-station `covered / partial / not_covered`, note, last reviewed; derived gap summary shown alongside the editable status.
5. **Moderation** — all reports, filters, review history, resolution notes.
6. **Audit** — RailCare audit events with actor, action, target, timestamp, and safe metadata (field names, status transitions; no report details or preference values).

Admin UI is server-protected with `railcare.facilities.manage`; audit tab additionally requires `admin.audit.read`.

---

## 5. Data model

Add seven tables to `db/schema.sql`. Keep MySQL 8 / InnoDB / utf8mb4 and the existing naming style.

### 5.1 `railcare_sources`

- `source_id VARCHAR(32) PK`
- `name VARCHAR(120) NOT NULL`
- `kind VARCHAR(24) NOT NULL` — `operator`, `station_notice`, `field_check`, `demo_seed`, `provider`
- `reference_url VARCHAR(255) NULL`
- `note VARCHAR(255) NULL`
- `is_sample TINYINT(1) NOT NULL DEFAULT 0`
- `created_at`, `updated_at`

### 5.2 `railcare_facilities`

- `facility_id VARCHAR(40) PK` (readable seed IDs + UUIDs for new records)
- `station_code VARCHAR(10) NOT NULL` → `stations(station_code)`
- `facility_type VARCHAR(32) NOT NULL` — `medical_room`, `first_aid`, `help_desk`, `lift`, `ramp`, `accessible_toilet`, `wheelchair_assistance`, `accessible_entrance`, `waiting_room`, `drinking_water`, `other`
- `name VARCHAR(120) NOT NULL`
- `description VARCHAR(500) NULL`
- `platform_number VARCHAR(5) NULL`
- `zone VARCHAR(60) NULL` — concourse / entrance / platform / other
- `directions VARCHAR(500) NULL`
- `status VARCHAR(16) NOT NULL DEFAULT 'unknown'` — `available`, `limited`, `unavailable`, `unknown`
- `availability_note VARCHAR(255) NULL`
- `opening_hours VARCHAR(120) NULL`
- `location_confidence VARCHAR(12) NOT NULL DEFAULT 'text'` — `mapped`, `text`
- `map_x DECIMAL(5,2) NULL`, `map_y DECIMAL(5,2) NULL`, `map_level VARCHAR(20) NULL`
- `source_id VARCHAR(32) NOT NULL` → `railcare_sources`
- `verification_status VARCHAR(16) NOT NULL DEFAULT 'unverified'` — `unverified`, `verified`
- `last_verified_at DATETIME NULL`
- `verified_by CHAR(36) NULL` → `users(user_id)`
- `is_sample TINYINT(1) NOT NULL DEFAULT 0`
- `is_active TINYINT(1) NOT NULL DEFAULT 1`
- `created_at`, `updated_at`
- Indexes: `(station_code, facility_type)`, `(status)`, `(is_active)`; CHECK constraints for type/status/confidence and `map_x/map_y` range when mapped.

### 5.3 `railcare_facility_tags`

- `facility_id VARCHAR(40)` → facilities, `ON DELETE CASCADE`
- `tag VARCHAR(32)` — `step_free`, `lift`, `ramp`, `accessible_toilet`, `wheelchair_assistance`, `hearing_support`, `visual_support`, `staffed`, `medical`, `seating`, `water`, `baby_care`
- PK `(facility_id, tag)`; index on `tag`.

### 5.4 `railcare_preferences`

- `user_id CHAR(36) PK` → users, `ON DELETE CASCADE`
- `step_free`, `lift_required`, `wheelchair_assistance`, `hearing_support`, `visual_support` — `TINYINT(1) NOT NULL DEFAULT 0`
- `extra_boarding_minutes TINYINT UNSIGNED NOT NULL DEFAULT 0` — allowed `0, 15, 30, 45`
- `updated_at`

### 5.5 `railcare_reports`

- `report_id CHAR(36) PK`
- `reference_code VARCHAR(12) NOT NULL UNIQUE` — e.g. `RC-7F3K2`
- `facility_id VARCHAR(40) NULL` → facilities, `ON DELETE SET NULL`
- `station_code VARCHAR(10) NOT NULL` → stations
- `facility_type VARCHAR(32) NULL` — required when `report_type = 'missing'`
- `report_type VARCHAR(16) NOT NULL` — `missing`, `unavailable`, `incorrect`, `other`
- `details VARCHAR(1000) NOT NULL`
- `status VARCHAR(16) NOT NULL DEFAULT 'unverified'` — `unverified`, `reviewing`, `resolved`, `rejected`
- `submitted_by CHAR(36) NOT NULL` → users
- `share_preferences TINYINT(1) NOT NULL DEFAULT 0`
- `shared_preferences JSON NULL` — snapshot only when explicitly shared
- `reviewed_by CHAR(36) NULL`, `reviewed_at DATETIME NULL`, `review_note VARCHAR(500) NULL`
- `created_at`, `updated_at`
- Indexes: `(status, created_at)`, `(station_code)`, `(submitted_by)`.

### 5.6 `railcare_station_coverage`

- `station_code VARCHAR(10) PK` → stations
- `coverage_status VARCHAR(16) NOT NULL DEFAULT 'partial'` — `covered`, `partial`, `not_covered`
- `note VARCHAR(255) NULL`
- `updated_by CHAR(36) NULL`, `updated_at`
- The UI still derives listed/gap detail from facilities; this table records the operator/admin coverage assessment.

### 5.7 `railcare_boarding_guides`

- `guide_id BIGINT UNSIGNED AUTO_INCREMENT PK`
- `train_number VARCHAR(5) NOT NULL` → trains
- `station_code VARCHAR(10) NOT NULL` → stations
- `coach_code VARCHAR(5) NOT NULL`
- `platform_number VARCHAR(5) NULL`
- `board_from VARCHAR(12) NOT NULL DEFAULT 'unknown'` — `front`, `middle`, `rear`, `unknown`
- `walk_note VARCHAR(300) NULL`
- `accessible_entrance VARCHAR(200) NULL`
- `assistance_point VARCHAR(200) NULL`
- `source_id VARCHAR(32) NOT NULL` → sources
- `is_sample TINYINT(1) NOT NULL DEFAULT 0`
- `verification_status VARCHAR(16) NOT NULL DEFAULT 'unverified'`
- `last_verified_at DATETIME NULL`, `verified_by CHAR(36) NULL`
- `created_at`, `updated_at`
- Unique `(train_number, station_code, coach_code)`.

### 5.8 Seed strategy

1. `db/schema.sql` — add the seven tables.
2. `scripts/db-setup.mjs` — before running `db/seed.sql`, upsert `POPULAR_STATIONS` into `stations` (code, name, state, zone, lat, lng). Add `BVI` to `lib/stations-data.js` because the sample 12952 route stops there.
3. `db/seed.sql` — add permissions 7–13 and role mappings; add the 3 sample trains (`12952`, `22436`, `12002`) with origin/destination FKs.
4. New `db/seed-railcare.sql` — sources, ~30 sample facilities across the three sample routes, tags, station coverage, and a few sample boarding guides for `12952` at NDLS/MMCT/BRC.
5. Add `002_railcare` to the `schema_migrations` ledger.
6. Add optional `scripts/db-demo.mjs` + `npm run db:demo` for demo accounts (`DEMO_PASSWORD` required; print emails only).

Seed rules:

- Every seeded facility/guide is `is_sample = 1`, `verification_status = 'unverified'`, `last_verified_at = NULL`.
- Seed sources are clearly labelled, e.g. `RailSync demo seed (illustrative)` and `Station notice sample (illustrative)`.
- Deliberate gaps: RTM has only a help desk; ST lacks a lift/ramp and accessible toilet; at least one route stop has no medical listing. This lets the UI demonstrate real coverage gaps without inventing unavailability.
- Include 2–4 mapped facilities at NDLS/BRC/MMCT so the schematic can be shown; use text-only records elsewhere.

### 5.9 Coverage rules

Minimum listed needs per station:

- medical (`medical_room` or `first_aid`)
- help desk
- step-free access (`lift`, `ramp`, or an `accessible_entrance` tagged `step_free`)
- accessible toilet
- wheelchair assistance

For each stop:

- `All 5 needs listed` — one or more active listings for each need.
- `N of 5 needs listed` — partial.
- `No RailCare listings` — no active facilities.
- `No listing` is **not** “unavailable”. Copy must say “not listed in RailCare” and point to station staff.

### 5.10 Facility status display matrix

| Data state | Dot | Label |
|---|---|---|
| Sample + unverified | amber | `SAMPLE · NOT VERIFIED` |
| Unverified | amber | `UNVERIFIED LISTING` |
| Verified + available | green | `VERIFIED AVAILABLE · <date>` |
| Verified + limited | amber | `VERIFIED LIMITED · <date>` |
| Verified + unavailable | red | `VERIFIED UNAVAILABLE · <date>` |
| Verified + unknown | grey | `VERIFIED · AVAILABILITY UNKNOWN` |
| No record | hollow grey | `NO LISTING · COVERAGE GAP` |

Red is reserved for a real verified-unavailable state. Grey is not a signal aspect; it is a neutral data state. Never use green for an unverified listing.

---

## 6. Permissions and server enforcement

Extend `lib/auth/authorize.js`:

```js
RAILCARE_PREFS_MANAGE: 'railcare.preferences.manage',
RAILCARE_REPORT_SUBMIT: 'railcare.reports.submit',
RAILCARE_REPORTS_REVIEW: 'railcare.reports.review',
RAILCARE_FACILITIES_UPDATE: 'railcare.facilities.update',
RAILCARE_FACILITIES_MANAGE: 'railcare.facilities.manage',
RAILCARE_SOURCES_MANAGE: 'railcare.sources.manage',
RAILCARE_COVERAGE_MANAGE: 'railcare.coverage.manage',
```

Role mapping:

| Role | RailCare permissions |
|---|---|
| passenger | `preferences.manage`, `reports.submit` |
| operator | passenger + `reports.review`, `facilities.update` |
| admin | operator + `facilities.manage`, `sources.manage`, `coverage.manage` |

Enforcement:

- Pages: `getCurrentUser()` + `requirePermission(...)` for preferences, operator queue, and admin. Public pages never redirect.
- APIs: `getCurrentUser()` + `hasPermission(...)`. Return 401 when signed out, 403 when signed in without permission. Do not rely on hidden buttons.
- Every mutation: `isSameOrigin(request)`, `readJson`, validation, parameterised SQL, `Cache-Control: no-store`.
- Reports: rate limit per user and IP (`checkRateLimit`); cap details at 1000 chars; max 8 reports/hour per user.
- Admin archive is soft delete (`is_active = 0`) so report history and audit references remain valid.
- Facility/guide verification fields are only writable by the operator/admin endpoints, never by report submission.
- Report owners can read only their own reports; operators/admins can read the queue.
- Health articles are public content, not user-generated.

---

## 7. API surface

### Public

| Method | Route | Returns |
|---|---|---|
| `GET` | `/api/railcare/journeys?train=&date=&coach=` | train identity, route source, ordered stops, per-stop support counts/coverage, coach list, selected stop summary |
| `GET` | `/api/railcare/stations?q=&page=` | station directory: code, name, zone, facility counts, listed coverage |
| `GET` | `/api/railcare/stations/[code]` | station meta, active facilities with tags/source, coverage, guides, gaps |
| `GET` | `/api/railcare/facilities?q=&station=&type=&platform=&need=&status=&page=` | directory page |
| `GET` | `/api/railcare/articles` | reviewed article index (or static pages) |

Public responses include only public facility fields and source metadata. No preferences, reporter identity, or report details.

### Signed in

| Method | Route | Purpose |
|---|---|---|
| `GET` | `/api/railcare/preferences` | own preferences only |
| `PUT` | `/api/railcare/preferences` | upsert own preferences |
| `POST` | `/api/railcare/reports` | create `unverified` report, optional preference snapshot |
| `GET` | `/api/railcare/reports/mine` | own reports and statuses |

### Operator

| Method | Route | Purpose |
|---|---|---|
| `GET` | `/api/operations/railcare/reports?status=&station=&type=&page=` | review queue |
| `PATCH` | `/api/operations/railcare/reports/[id]` | start review / resolve / reject, optional facility update |
| `PATCH` | `/api/operations/railcare/facilities/[id]` | availability, hours, notes, verify |

### Admin

| Method | Route | Purpose |
|---|---|---|
| `GET`/`POST` | `/api/admin/railcare/facilities` | list/create |
| `PATCH`/`DELETE` | `/api/admin/railcare/facilities/[id]` | edit/archive |
| `GET`/`POST` | `/api/admin/railcare/sources` | list/create |
| `PATCH` | `/api/admin/railcare/sources/[id]` | edit/archive |
| `PATCH` | `/api/admin/railcare/coverage/[station]` | coverage assessment |
| `GET` | `/api/admin/railcare/reports` | all reports/moderation |
| `GET` | `/api/admin/audit?scope=railcare` | filtered audit |

Route handlers follow existing conventions: `dynamic = 'force-dynamic'`, `runtime = 'nodejs'`, `await params`, `NextResponse.json`, no-store.

---

## 8. Journey + facility matching logic

Create pure modules so the rules are testable without MySQL.

`lib/railcare/journey.js`

- `getJourney(trainNumber, date, coach)`:
  - call `trackTrainLive(trainNumber, date)`.
  - if it fails, fall back to the simulator; the endpoint still returns a valid sample journey.
  - normalise stops: code, name, platform, scheduled arrival/departure, day offset, status, lat/lng.
  - preserve `source` (`railkit-live` / `simulator`) and label it separately from facility sources.
  - fetch facilities for all stop codes in one query and group in JS.
  - compute per-stop `{ medical, accessibility, assistance }` counts and listed coverage.
  - never assert a facility exists because a station is a stop.
- Export the sample train list (`listDemoTrains`) and `getDemoTrain` from `lib/railkit.js` for the selector.

`lib/railcare/coverage.js`

- `summarizeCoverage(facilities)` → `{ listed, missing, total }`
- `stationCoverage(facilities)` → `{ status: 'covered' | 'partial' | 'none', needs: [...] }`
- `gapCopy(need, stationName)` → consistent wording.

`lib/railcare/access.js`

- `matchPreferences(facility, preferences)` → `{ matched, reasons[] }`.
- Mapping:
  - `step_free` → tag `step_free`
  - `lift_required` → type `lift` or tag `lift`
  - `wheelchair_assistance` → type `wheelchair_assistance`
  - `hearing_support` → tag `hearing_support`
  - `visual_support` → tag `visual_support`
- `extra_boarding_minutes` affects the checklist only, not facility matching.
- Matching only highlights; the full list is always shown.

`lib/railcare/share-card.js`

- `buildQuickHelpCard({ trainNumber, trainName, coach, nextStop, date })` returns the exact text.
- Tests assert the output contains train/coach/next stop/date and does not contain name, PNR, seat, preferences, station codes beyond the next stop, or account data.

`lib/railcare/format.js`

- IST date/time formatting, `formatLastVerified`, `freshnessLabel`, `formatJourneyDate`.
- “Not verified” when null; never substitute the created timestamp for verification.

`lib/railcare/reports.js`

- `createReport`, `listMyReports`, `listReviewQueue`, `reviewReport`.
- `reviewReport` uses `withTransaction`:
  1. conditional report status update;
  2. optional facility update with `verification_status='verified'`, `last_verified_at`, `verified_by`;
  3. audit insert on the same connection.
- Extend `writeAuditEvent` to accept an optional executor/connection, or add a small `writeAuditEventWithConnection` helper.

Audit actions:

- `railcare.report.submit`
- `railcare.report.review`
- `railcare.facility.create`
- `railcare.facility.update`
- `railcare.facility.verify`
- `railcare.facility.archive`
- `railcare.source.create`
- `railcare.source.update`
- `railcare.source.archive`
- `railcare.coverage.update`

Audit metadata never includes report details or preference values. Report submission metadata is limited to report id, station code, type, and optional facility id.

---

## 9. Design system implementation

Add `app/railcare.css` and import it after `signal.css` in `app/layout.js`. Reuse tokens; do not introduce a new palette.

Key classes:

- `.rc-head`, `.rc-source-line`
- `.rc-ribbon`, `.rc-stop`, `.rc-stop-node`, `.rc-stop-code`, `.rc-stop-name`, `.rc-stop-meta`, `.rc-stop-support`
- `.rc-work`, `.rc-main`, `.rc-side`
- `.rc-panel`, `.rc-panel-head`, `.rc-panel-body`
- `.rc-facility`, `.rc-facility-row`, `.rc-facility-title`, `.rc-facility-meta`, `.rc-facility-status`, `.rc-facility-source`
- `.rc-dot` with `.is-green`, `.is-amber`, `.is-red`, `.is-grey`, `.is-empty`
- `.rc-gap`, `.rc-gap-list`
- `.rc-filters`, `.rc-results`, `.rc-pagination`
- `.rc-schematic`, `.rc-platform`, `.rc-marker`, `.rc-legend`
- `.rc-prefs`, `.rc-check`, `.rc-save-note`
- `.rc-checklist`, `.rc-check-row`, `.rc-progress`
- `.rc-quick-card`, `.rc-quick-row`, `.rc-quick-actions`
- `.rc-report`, `.rc-report-types`, `.rc-report-result`, `.rc-report-note`
- `.rc-queue`, `.rc-queue-row`, `.rc-queue-detail`
- `.rc-admin-tabs`, `.rc-admin-grid`, `.rc-editor`, `.rc-audit-meta`

Visual rules:

- Route stops use the existing line-and-node ribbon, saffron endpoints/selection, muted intermediate stops.
- Facility rows are rules, not cards. One glass surface for the working area; one raised panel for station/detail.
- Mono stack for station codes, platforms, times, report references, and train numbers.
- Source/freshness line directly beside the data it qualifies.
- Signal colors only for actual status. No decorative green/amber/red.
- “SAMPLE”/“UNVERIFIED” stamps are bordered mono labels, not pills.
- Keep the page usable at 1120 / 900 / 760 / 520 px; ribbon scrolls horizontally, work area stacks.
- Focus-visible uses the existing saffron outline; schematic has a text equivalent; report result uses `aria-live="polite"`.
- Respect `prefers-reduced-motion`; no entrance animation is required.

---

## 10. File map

### New

```
db/seed-railcare.sql
lib/railcare/constants.js
lib/railcare/validation.js
lib/railcare/format.js
lib/railcare/coverage.js
lib/railcare/access.js
lib/railcare/share-card.js
lib/railcare/journey.js
lib/railcare/facilities.js
lib/railcare/preferences.js
lib/railcare/reports.js
lib/railcare/sources.js
lib/railcare/articles.js
lib/railcare/helplines.js
app/railcare.css
app/railcare/stations/[code]/page.js
app/railcare/directory/page.js
app/railcare/preferences/page.js
app/railcare/health/page.js
app/railcare/health/[slug]/page.js
app/operations/railcare/page.js
app/admin/railcare/page.js
app/api/railcare/journeys/route.js
app/api/railcare/stations/route.js
app/api/railcare/stations/[code]/route.js
app/api/railcare/facilities/route.js
app/api/railcare/preferences/route.js
app/api/railcare/reports/route.js
app/api/railcare/reports/mine/route.js
app/api/operations/railcare/reports/route.js
app/api/operations/railcare/reports/[id]/route.js
app/api/operations/railcare/facilities/[id]/route.js
app/api/admin/railcare/facilities/route.js
app/api/admin/railcare/facilities/[id]/route.js
app/api/admin/railcare/sources/route.js
app/api/admin/railcare/sources/[id]/route.js
app/api/admin/railcare/coverage/[station]/route.js
app/api/admin/railcare/reports/route.js
components/railcare/RailCareWorkbench.js
components/railcare/JourneyHeader.js
components/railcare/JourneySupportRibbon.js
components/railcare/StationSupportPanel.js
components/railcare/FacilityRow.js
components/railcare/SourceStamp.js
components/railcare/CoverageGaps.js
components/railcare/FacilitySchematic.js
components/railcare/FacilityDirectoryFilters.js
components/railcare/FacilityDirectoryTable.js
components/railcare/StationDirectoryTable.js
components/railcare/AccessibilityPreferencesForm.js
components/railcare/JourneyChecklist.js
components/railcare/BoardingGuidance.js
components/railcare/QuickHelpCard.js
components/railcare/ReportFacilityForm.js
components/railcare/EmergencyContacts.js
components/railcare/HealthArticle.js
components/railcare/operator/ReportQueue.js
components/railcare/operator/ReportReviewPanel.js
components/railcare/admin/RailCareAdmin.js
components/railcare/admin/FacilityEditor.js
components/railcare/admin/SourceEditor.js
components/railcare/admin/CoverageEditor.js
scripts/db-demo.mjs
tests/railcare-validation.test.js
tests/railcare-coverage.test.js
tests/railcare-access.test.js
tests/railcare-share-card.test.js
```

### Modified

```
db/schema.sql                       add tables
db/seed.sql                         add permissions/role mappings, sample trains
scripts/db-setup.mjs                seed stations before SQL seeds; run seed-railcare.sql; ledger
lib/auth/authorize.js               add RailCare permissions
lib/auth/audit.js                   optional executor/connection for transactions
lib/auth/user.js                    audit action/target filters
lib/railkit.js                      export sample train helpers; keep source field
lib/stations-data.js                add BVI
app/railcare/page.js                replace static page with server data + workbench
app/layout.js                       import railcare.css
components/SiteChrome.js            RailCare nav, review/admin links, emergency button + drawer
components/Navbar.js                make RailCare a real link
components/EmergencyDrawer.js       shared helplines + station staff guidance
app/signal.css                      retire the old static .railcare-* block after the new page ships
app/operations/page.js              link to review queue and unverified count
app/admin/users/page.js             link to RailCare admin
app/admin/audit/page.js             scope filter + metadata detail
README.md / PRODUCT.md / DESIGN.md / ARCHITECTURE.md   concise RailCare sections
package.json                        db:demo script
```

Delete/replace `components/RailCareDesk.js` after the new workbench is wired. Do not keep two RailCare implementations. The old `.railcare-*` rules in `app/signal.css` are only used by that component and should be removed once the replacement is live.

---

## 11. Delivery phases

### Phase 0 — Foundation

- Add schema, permissions, station/train seeds, RailCare seed SQL, ledger.
- Add constants, validation, format helpers.
- Add `app/railcare.css` skeleton and import it.
- Wire `SiteChrome` RailCare link and emergency drawer/button.

**Done when:** `npm run db:setup` succeeds from an empty local DB; permissions appear in `seed.sql`; `/railcare` still renders (old UI) with the new nav link; `npm test` passes.

### Phase 1 — Public journey, station detail, directory

- Journey API + `RailCareWorkbench` + support ribbon.
- Station detail page + facility rows + source stamps + gaps.
- Directory page + filters + pagination.
- Schematic/text fallback.
- Route source vs facility source labels.

**Done when:** logged-out users can select 12952/22436/12002, see support at every stop, open a station, filter the directory by all five required facets, and every facility shows source/freshness (or “not verified”).

### Phase 2 — Reports and operator queue (demo-critical)

- Report form + sign-in gate + POST endpoint + rate limiting.
- My reports list.
- Operator queue page + detail panel + review transitions + optional facility update + transactional audit.
- Unverified/resolved labels on station detail.

**Done when:** a passenger submits a report, sees `Unverified · RC-…`, an operator resolves it with a facility update, the station page changes to `VERIFIED …` with the operator’s timestamp, and the audit log has both events. A non-operator gets 403.

### Phase 3 — Preferences, checklist, boarding, quick card

- Preferences page/API + private matching on the journey desk.
- Journey checklist with localStorage.
- Coach-aware boarding guidance from seeded guides with explicit verification state.
- Quick-help card with exact four fields + copy/share.

**Done when:** preferences change highlights only; the checklist persists per train/date on one device; unknown coach guidance says so; quick card text contains no identity, PNR, preferences, or health data.

### Phase 4 — Admin management

- Facilities CRUD/archive + tags + map fields.
- Sources CRUD/archive with usage guard.
- Coverage editor.
- Moderation history.
- Audit page scope/filter and safe metadata.
- Admin nav links.

**Done when:** an admin can create a facility, assign a source, archive it without breaking reports, change coverage, and see every change in audit. Non-admin gets 403 on every admin API.

### Phase 5 — Emergency, health library, polish, docs

- Shared helplines + drawer updates + RailCare urgent-help block.
- Static health articles + disclaimers.
- Responsive/dark/light/reduced-motion pass.
- README/PRODUCT/DESIGN/ARCHITECTURE updates.
- Demo script and verification checklist.

**Done when:** emergency contacts are reachable from RailCare and the global Help button; articles carry disclaimers and review dates; tests/lint/build pass; the demo flow can be run end to end.

---

## 12. Competition demo script

1. `npm run db:setup` then `DEMO_PASSWORD='…' npm run db:demo`.
2. Open `/railcare?train=12952&date=12-12-2026&coach=B2` while signed out.
   - Point out `Route: sample simulator`, `Facility directory: sample records · not verified`.
3. Walk the route ribbon: NDLS, KOTA, RTM, BRC, ST, BVI, MMCT. Point out counts and explicit gaps.
4. Open `/railcare/stations/BRC`:
   - medical room, wheelchair assistance, lift, accessible toilet
   - source, last-verified state, schematic and text directions
   - “No listing is not the same as unavailable.”
5. Sign in as the demo passenger.
   - Save step-free + wheelchair + 30 minutes extra boarding time.
   - Return to the journey: matching facilities show `For you`; checklist updates; boarding guidance shows `Sample · not verified`.
   - Copy the quick-help card; show that it contains only train, coach, next stop, date.
6. Submit “Accessible toilet unavailable” at BRC.
   - Show `Report received · Unverified · RC-XXXX · Pending operator review`.
   - Explicitly say: “This is queued for review, not sent to railway staff.”
7. Sign in as the demo operator; open `/operations/railcare`.
   - Open the report; show that no preferences were shared (or use the checkbox in step 6 to demonstrate explicit sharing).
   - Resolve with `status = unavailable` and a note; verify the facility.
8. Return to `/railcare/stations/BRC`.
   - Show `VERIFIED UNAVAILABLE · <operator> · <time>` and the resolution note.
9. Sign in as the demo admin; open `/admin/railcare`.
   - Add/edit a facility or source; change coverage; open moderation/audit.
   - `/admin/audit?scope=railcare` shows submission, review, and facility/source/coverage changes.
10. Logged-out check: `/operations/railcare` and `/admin/railcare` redirect; direct PATCH requests return 403.

---

## 13. Verification

Run:

```bash
npm test
npm run lint
npm run build
npm run db:setup
npm run db:check
```

Focused tests:

- `railcare-validation.test.js` — facility types/statuses/tags, report payloads, preferences, filter parsing.
- `railcare-coverage.test.js` — coverage/gap computation, status labels, freshness labels.
- `railcare-access.test.js` — preference/tag matching.
- `railcare-share-card.test.js` — exactly four journey facts, no PII.

Manual checks:

- Public `/railcare`, `/railcare/stations/BRC`, `/railcare/directory` with no session.
- Signed-out report attempt → sign-in prompt; no DB row.
- Signed-in report → DB row `unverified`; UI reference matches.
- Operator queue → resolve; DB facility verification fields set; audit row; station page updates.
- Non-operator/non-admin page + API access returns redirect/403.
- Preferences are absent from public journey/station/directory responses and from the quick-help text.
- Emergency drawer opens from RailCare and the global Help button.
- Light/dark/mobile layouts; keyboard-only navigation; focus visible; schematic has a text equivalent.
- Grep the rendered sample pages for “live”, “verified”, “sent”, and “notified” to confirm no unsupported claims.

---

## 14. Risks, non-goals, and open choices

### Risks

- **DB dependency:** the app already needs MySQL for auth, but RailCare adds more DB-backed public pages. If MySQL is unavailable, public browsing should show a clear “support directory unavailable” state rather than crash. Add a small error boundary/fallback.
- **Seed ordering:** facilities reference `stations`, and guides reference `trains`. Seed station/train master data before `db/seed-railcare.sql`; otherwise FK inserts fail.
- **Transaction audit:** `writeAuditEvent` currently uses the pool. Extend it to accept the transaction connection, or the report/facility/audit writes can partially fail.
- **In-memory rate limiting:** `checkRateLimit` is per instance. Fine for the demo; document the limitation.
- **Schematic accuracy:** only render mapped markers when the record explicitly has coordinates/confidence. Never derive coordinates from station lat/lng.
- **Route source vs facility source:** a provider-backed route does not verify facilities. Keep the two source lines separate.
- **Station master size:** `POPULAR_STATIONS` is 128 entries, not 7,300. Seed what exists; add `BVI`; do not claim full national coverage.
- **Legacy navigation:** the `/overview` RailCare tab is currently dead. Fix it in the same change or the feature looks broken from the old shell.

### Non-goals

- No real medical diagnosis, symptom checker, dosage, or treatment guidance.
- No live facility feed from Indian Railways, no guaranteed real-time availability.
- No indoor navigation or turn-by-turn wayfinding.
- No PNR, passenger name, seat number, or health data in the quick-help card.
- No automatic sharing of preferences with reports or operators.
- No native mobile app, push notifications, or SMS.
- No replacement of official emergency services or railway staff.

### Choices to confirm before implementation

1. **Operator scope:** availability/hours/notes + verification only (recommended), or full facility editing?
2. **Health library:** static reviewed content (recommended), or an admin-managed CMS table?
3. **Station location:** SVG schematic + text fallback (recommended), or a Leaflet map?
4. **Demo accounts:** add `scripts/db-demo.mjs` with an env-supplied password (recommended), or use manual registration + `db:set-role`?
5. **My reports:** include a small signed-in “My reports” list (recommended), or keep reports visible only to operators?
