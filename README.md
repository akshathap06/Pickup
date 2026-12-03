# PickUp: Subscription-Based Ride Sharing

A full-stack iOS ride-sharing app where **drivers pay a flat monthly subscription instead of a per-ride commission**. Riders request trips with upfront pricing, drivers accept them in real time, and both sides follow the ride live from pickup to drop-off.

Built with **Expo / React Native + TypeScript** on the client and **Supabase (PostgreSQL, Realtime, Edge Functions)** on the backend, with Mapbox routing and RevenueCat subscriptions.

## Highlights

- **Real-time ride updates:** riders and drivers subscribe to Postgres changes over Supabase Realtime (WebSockets). New requests, acceptances and status changes reach both apps instantly, with no polling.
- **Race-free ride matching:** accepting a ride is a single atomic `UPDATE … WHERE status = 'requested' AND driver_id IS NULL` inside a Postgres function. If two drivers tap "Accept" at the same moment, exactly one wins and the other gets a clear "no longer available" error.
- **State machine enforced in the database:** a trigger allows only valid transitions (`requested → accepted → en_route → arrived → in_progress → completed`, plus cancel before pickup). Any other change is rejected, whichever client sends it.
- **Server-side pricing:** a Deno Edge Function calls the Mapbox Directions API and returns an upfront fare (base + per-km + per-minute) validated with Zod, so the client can't change the price.
- **Subscription gating:** RevenueCat handles Apple in-app subscriptions, a webhook Edge Function syncs status to Postgres, and only drivers with an active subscription can see or accept requests.
- **Row Level Security everywhere:** every table is locked down with RLS policies keyed to `auth.uid()`.

## Architecture

```mermaid
flowchart LR
    subgraph Client["iOS app (Expo / React Native)"]
        R[Rider screens]
        D[Driver screens]
    end

    subgraph Supabase
        DB[(PostgreSQL<br/>RLS + triggers)]
        RT[Realtime<br/>WebSockets]
        EF1[Edge Function<br/>price-quote]
        EF2[Edge Function<br/>enforce-driver-sub]
        EF3[Edge Function<br/>webhook-revenuecat]
    end

    R -- request ride --> DB
    D -- accept_ride RPC --> DB
    DB -- row changes --> RT -- live updates --> R & D
    R -- fare quote --> EF1 -- directions --> MB[Mapbox API]
    D -- check access --> EF2 --> DB
    RC[RevenueCat] -- subscription events --> EF3 --> DB
```

## Ride lifecycle

```mermaid
stateDiagram-v2
    [*] --> requested
    requested --> accepted: driver accepts (atomic)
    accepted --> en_route
    en_route --> arrived
    arrived --> in_progress
    in_progress --> completed
    requested --> canceled
    accepted --> canceled
    en_route --> canceled
    arrived --> canceled
    completed --> [*]
    canceled --> [*]
```

## Tech stack

| Layer | Tools |
| --- | --- |
| Mobile | Expo SDK 51, React Native 0.74, TypeScript (strict), React Navigation, NativeWind, React Native Maps, React Hook Form + Zod, MMKV |
| Backend | Supabase: PostgreSQL with Row Level Security, Realtime, Auth, Edge Functions (Deno + TypeScript) |
| Services | Mapbox Directions (routing and pricing), RevenueCat (Apple subscriptions), Expo Notifications |

## Project layout

```
app/
  screens/      Rider, driver, auth, onboarding and subscription screens
  state/        useAuth, useRide (Realtime subscriptions + ride actions)
  components/   Map, MapPicker, RideCard, buttons
  lib/          Supabase client, pricing, location, payments, purchases
server/
  schema.sql             Tables, enums, RLS policies
  migrations/            Atomic ride acceptance + ride state machine
  edge-functions/        price-quote, enforce-driver-sub, webhook-revenuecat
```

## Running locally

Prerequisites: Node 18+, Xcode (iOS Simulator), and accounts for Supabase, Mapbox and RevenueCat.

```bash
npm install
cp env.example .env           # add your Supabase, Mapbox and RevenueCat keys
```

1. **Database:** in the Supabase SQL editor, run `server/schema.sql`, then `server/migrations/001_ride_lifecycle.sql`.
2. **Edge Functions:**
   ```bash
   supabase link --project-ref <your-project-ref>
   supabase functions deploy price-quote
   supabase functions deploy enforce-driver-sub
   supabase functions deploy webhook-revenuecat
   supabase secrets set MAPBOX_ACCESS_TOKEN=<token>
   ```
3. **Start the app:**
   ```bash
   npx expo start --ios
   ```

More detail is in [`setup-supabase.md`](./setup-supabase.md).

## Pricing model

Fares are computed on the server from Mapbox route distance and duration:

```
fare = $2.00 base + $1.25 per km + $0.25 per minute
```

## Roadmap

- Driver location streaming on the rider's map during `en_route`
- Push notifications for every status change
- Ratings and driver document verification UI
- Automated tests for the ride state machine and Edge Functions
