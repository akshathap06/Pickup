# PICKUP Mobile Prototype

An Expo and React Native prototype for exploring rider/driver workflows, Supabase-backed ride state, server-side price quotes, and subscription-gated driver access.

> This repository is a mobile prototype. It is separate from the newer Node.js, Socket.io, Redis, PostgreSQL, and OSRM architecture described on the author's résumé.

## Problem

Ride-sharing products must coordinate identity, location, pricing, ride state, driver access, and two different user experiences. This codebase explores those boundaries in a mobile-first application without presenting the prototype as a production dispatch system.

## Implemented capabilities

- Email authentication and profile roles through Supabase.
- Rider and driver navigation flows.
- Ride creation and status updates backed by PostgreSQL/Supabase.
- Supabase Realtime subscriptions for ride changes.
- Edge functions for price quotes, driver-subscription checks, and RevenueCat webhooks.
- Foreground/background location permission and update helpers.
- Schema and row-level security policies in `server/schema.sql`.

## Prototype boundaries

- Driver selection currently uses mock driver records.
- The map picker intentionally renders a placeholder in Expo Go.
- Vehicle persistence and document upload are marked TODO in the app.
- Subscription UI and edge-function scaffolding exist, but end-to-end store purchase verification requires external RevenueCat and Apple configuration.
- No production dispatch, payment capture, safety, support, or regulatory workflow is claimed.

## Architecture

```mermaid
flowchart LR
    APP[Expo / React Native] --> AUTH[Supabase Auth]
    APP --> DB[(PostgreSQL + RLS)]
    DB --> RT[Supabase Realtime]
    APP --> FN[Edge Functions]
    FN --> MAP[Mapbox directions]
    FN --> RC[RevenueCat webhook]
```

## Stack

TypeScript, React Native, Expo SDK 51, React Navigation, Supabase, PostgreSQL, Deno edge functions, RevenueCat, and Mapbox.

## Setup

```bash
git clone https://github.com/akshathap06/Pickup.git
cd Pickup
npm ci
cp env.example .env
npm start
```

Configure the public client identifiers in `.env`, apply `server/schema.sql` in a development Supabase project, and deploy the functions from `server/edge-functions/` when testing backend integrations. Never use production credentials in a shared demo environment.

## Verification

```bash
npm ci
npx tsc --noEmit
```

The edge functions run under Deno and are excluded from the Expo TypeScript check. They should be validated separately with the request examples in `server/examples/` and a dedicated non-production Supabase project.

## Repository structure

```text
app/components/       Shared mobile UI
app/screens/          Rider, driver, profile, and onboarding flows
app/state/            Authentication and ride state
app/lib/              Supabase, location, and pricing clients
server/edge-functions Deno functions
server/examples/      Manual HTTP requests
server/schema.sql     Database schema and RLS policies
```

## Engineering decisions

- Supabase combines identity, persistence, and realtime delivery for rapid prototyping, at the cost of tighter platform coupling.
- Pricing runs server-side so clients do not control fare calculations.
- Row-level security is the primary authorization boundary and must be tested against every role before deployment.
- Mobile and Deno code use separate type-checking environments.

## Screenshots

Recommended captures:

1. `docs/images/rider-request.png` - pickup/destination and quote workflow.
2. `docs/images/driver-dashboard.png` - driver availability and ride requests.
3. `docs/images/ride-status.png` - ride detail and lifecycle state.

Place the first image after "Implemented capabilities" and the remaining two in this section. Use synthetic accounts and locations.

## Future work

- Replace mock driver selection with an authenticated availability query.
- Restore a tested native map implementation.
- Complete vehicle/document persistence and verification.
- Add unit tests for pricing and ride-state transitions.
- Add local Supabase integration tests and CI for Deno functions.

## License

No license has been selected. All rights remain with the repository owner until one is added.

