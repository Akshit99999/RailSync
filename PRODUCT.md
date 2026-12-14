# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

Rail passengers, railfans, and railway operations users. The project is intended to give each group access to train, station, route, reservation, and network information.

Three signed-in roles exist: `passenger`, `operator`, and `admin`. Public browsing needs no account.

## Product Purpose

RailSync is a railway information and demonstration app for exploring Indian train services. It has two equal workspaces:

- **RailSync** (`/overview`): train search and running status, station boards, PNR lookup, fare estimates, a booking demonstration, and an operations dashboard.
- **RailCare** (`/railcare`): journey-aware passenger support — station health and accessibility facilities, boarding guidance, a travel-health library, accessibility preferences, and facility reports reviewed by operators.

When no RailKit API key is configured, the app serves built-in simulated train data.

## Positioning

The project brings passenger lookup flows, a rail operations dashboard, and a station-support directory together in one interface. Its current data source may be a simulator; it must not imply live accuracy when it is not using a live provider. RailCare records are illustrative until an operator verifies them.

## Operating Context

The app runs in a browser as a Next.js App Router project. Users move between tools through in-app navigation and can share selected train views through URL query parameters (`?train=`, `?date=`, `?coach=`, `?stop=`).

Accounts, sessions, roles, saved items, audit records, and all RailCare records live in MySQL. There is no in-memory fallback for these records.

## Capabilities and Constraints

- Built with Next.js 16, React 19, Tailwind CSS, and JavaScript.
- Provides train search, running status, station boards, PNR status, fare estimation, a control dashboard, saved items, and a booking-flow demonstration.
- Provides the RailCare support hub: journey desk, station support, facility directory, travel-health library, preferences, and a report flow with operator review.
- Uses the RailKit SDK when an API key is configured and built-in sample/simulated data otherwise.
- MySQL 8 is the only database and the only SQL dialect. The schema is `db/schema.sql`; setup and check scripts are `npm run db:setup` and `npm run db:check`.
- Sessions are stored as hashed tokens in `auth_sessions`; permissions are checked on the server with `lib/auth/authorize.js`.
- Do not present simulated values, booking results, or operational metrics as verified live railway information.
- Do not present a RailCare facility as verified unless `verification_status = 'verified'` and an operator set it.

## Brand Commitments

The product name is RailSync. RailCare is the name of the passenger-support workspace and is presented next to RailSync, not under it.

## Evidence on Hand

- Built-in sample train and station data in `lib/railkit.js` and `lib/stations-data.js`.
- A MySQL schema for roles, permissions, users, sessions, audit, saved items, stations, trains, schedules, bookings, passengers, reviews, and 7 RailCare tables in `db/schema.sql`.
- Seeded sample data in `db/seed.sql` and `db/seed-railcare.sql`. Every seeded RailCare record is `is_sample = TRUE` and unverified.
- Nine Vitest suites in `tests/` covering validation, auth, sessions, rate limiting, and RailCare rules.
- No verified live performance metrics or real booking integration are present in the repository.

## Product Principles

- Make the source and freshness of railway data clear.
- Keep RailCare records honest: sample, unverified, and verified are separate states.
- Put common passenger lookup tasks within easy reach.
- Keep route, station, reservation, and operations tools available without making them appear more connected than they are.
- Treat sample booking and operational data as demonstrations.
- Keep accessibility preferences private: only the owner reads them, and they never enter public responses or shared cards.
