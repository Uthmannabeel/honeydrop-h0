# Architecture

## Overview

Honeydrop is a Next.js app with serverless API routes backed by DynamoDB. It does one
thing: tell you the moment a tripwire you planted is opened.

```mermaid
flowchart TD
    A[Attacker / reader opens planted asset] -->|GET /t/token.gif| T[Trigger route]
    T --> R[request.ts: extract IP / UA / referer]
    T --> RT[recordTrip]
    RT --> S{HoneydropStore}
    S -->|dev| L[LocalStore<br/>.data/honeydrop.json]
    S -->|prod| D[DynamoStore]
    D --> META[META item<br/>atomic hit counter]
    D --> EVT[EVT# items<br/>one per trip]
    U[Your console] -->|poll /api/tripwires| S
    T -->|1x1 pixel| A
```

## Request flows

### Arm a tripwire
1. `POST /api/tripwires` with a label, kind, and optional note.
2. A `Tripwire` is created with a fresh `nanoid` id and stored.

### Spring a tripwire (the trip)
1. A planted `<img>` fires `GET /t/<id>.gif` when the asset is opened.
2. The route extracts IP / User-Agent / referer from request headers.
3. `recordTrip` atomically increments the tripwire's hit counter **under an
   `attribute_exists` condition** (so hits on bogus ids are ignored) and appends an event.
4. The route always returns a 1×1 pixel — logging never blocks the response.

### Watch live
1. The console polls `GET /api/tripwires` (list) and `GET /api/tripwires/<id>` (trips).
2. New trips flash into the feed within seconds.

## Data model (DynamoDB single table)

| Access pattern | Index | Key |
|----------------|-------|-----|
| Get / update a tripwire | base table | `pk=TW#<id>`, `sk=META` |
| List a tripwire's trips | base table | `pk=TW#<id>`, `sk` begins_with `EVT#` (desc) |
| Recent tripwires (console) | GSI3 | `gsi3pk=ALL`, sorted by `gsi3sk=createdAt` |

`hits` is an atomic counter on the META item (`ADD hits :one`), so concurrent trips never
lose a count. Billing is `PAY_PER_REQUEST` — no capacity planning, scales without change.

## Why these choices

- **Pixel trigger on the Node runtime.** Reading request headers and writing to DynamoDB
  needs the Node runtime (`export const runtime = "nodejs"`), not edge.
- **Atomic counter + conditional write.** Accurate counts under concurrency, and bogus/expired
  ids can't create phantom tripwires.
- **Repository pattern.** Runs locally with a JSON file (zero cloud setup) and deploys to
  DynamoDB by flipping one env var — identical code paths.

## Ethics & scope

Honeydrop is defensive. Tripwires are meant for assets you own or are authorized to monitor;
the product copy states this explicitly. It records access to your own data — it is not a
covert tracker for third parties.
