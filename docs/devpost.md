# Honeydrop — Devpost submission

**Track:** Open Innovation
**Built with:** Vercel · Next.js 16 · AWS DynamoDB · TypeScript

## Inspiration

Most breaches are discovered far too late — the average is *months*. The painful gap isn't
prevention, it's **detection**: by the time you know your data left the building, it's already
gone. Defenders have long used "honeytokens" to close that gap, but they're fiddly to set up.
We wanted a one-minute version anyone can use.

## What it does

Honeydrop lets you plant invisible **tripwires** in your own files, repos, and credentials.

- **Arm** a tripwire and get a 1×1 pixel snippet.
- **Plant** it in a document, a private repo, a config file, an email.
- The instant anyone opens that asset, Honeydrop records a **trip** — time, source IP, device —
  and it appears live on your console. You learn your data leaked *the moment it happens*.

## How we built it

- **Frontend & API:** Next.js 16 (App Router, React 19) on Vercel. A live console that polls for trips.
- **Trigger:** a Node-runtime route at `/t/<id>.gif` returns a 1×1 pixel and logs the access. Logging
  never blocks the pixel, so the tripwire is invisible and instant.
- **Database:** AWS DynamoDB single-table design — an **atomic hit counter** on each tripwire (accurate
  under concurrency), per-trip event items, and a recent-index GSI for the console. `PAY_PER_REQUEST`.
- **Architecture:** a `HoneydropStore` repository interface with a local JSON backend for development
  and DynamoDB for production — the same code, switched by one env var.

## Defensive by design

Honeydrop is a defensive detection tool. Tripwires are for assets you own or are authorized to
monitor — the product says so plainly, and it only ever reports access to *your* data. We deliberately
did **not** build a covert "grab a stranger's IP" tracker. Honest scope is the point.

## Challenges

Making the trip both invisible and reliable: the pixel must return instantly even if logging fails,
and a hit on a deleted or bogus id must not silently create a phantom tripwire. We solved both with a
conditional atomic update (`attribute_exists` + `ADD hits`) and fully non-blocking logging.

## What's next

Bait API keys / AWS canary credentials, geo-IP enrichment, email + webhook alerts, and per-account
auth so teams can manage tripwires together.

## Links

- Live app: <!-- TODO: Vercel URL -->
- Repository: https://github.com/Uthmannabeel/honeydrop-h0
- Demo video: <!-- TODO -->
