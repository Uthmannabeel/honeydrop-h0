# Honeydrop — leak tripwires

Honeydrop lets you plant invisible **tripwires** (honeytokens) in your own documents,
repositories, and credentials. The instant one is opened, Honeydrop records a **trip** —
the time, source IP, and device — so you know the moment your data leaks or your system
is breached.

It is a **defensive** tool. You place tripwires in assets you own or are authorized to
monitor; it detects access to *your* data. It is not for tracking other people.

> Built for **H0: Hack the Zero Stack** (Open Innovation) — Next.js on Vercel + AWS DynamoDB.

## How it works

1. **Arm** a tripwire — give it a label (e.g. "Q3 salary spreadsheet").
2. **Plant** the generated 1×1 pixel snippet inside your own document, repo, or email.
3. **Get alerted** — if anyone opens it, the trip appears live on your console with IP + device.

## Stack

- **Frontend & API:** Next.js 16 (App Router, React 19) on Vercel.
- **Trigger:** a Node-runtime route handler at `/t/[token]` returns a 1×1 pixel and logs the trip.
- **Database:** AWS DynamoDB, single-table design with an atomic hit counter and a recent-index GSI.
- **Repository pattern:** a `HoneydropStore` interface with a local JSON backend for zero-setup dev
  and a DynamoDB backend for production — same code, selected by one env var.

## Run locally

```bash
npm run dev
# open http://localhost:3000  (uses the local JSON store, no cloud needed)
```

## Deploy (DynamoDB + Vercel)

```bash
# 1. Create the table (needs AWS credentials in your environment)
node scripts/create-table.mjs

# 2. Import the repo on vercel.com and set these env vars:
#    DATA_BACKEND=dynamodb
#    DYNAMODB_TABLE=honeydrop
#    AWS_REGION=us-east-1
#    AWS_ACCESS_KEY_ID / AWS_SECRET_ACCESS_KEY
```

See `docs/architecture.md` for the data model and request flows.
