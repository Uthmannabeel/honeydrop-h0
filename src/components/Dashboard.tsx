"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { FormEvent } from "react";
import type { Trip, Tripwire, TripwireKind } from "@/lib/types";
import { deviceLabel, relativeTime } from "@/lib/format";

const KINDS: { value: TripwireKind; label: string; hint: string }[] = [
  { value: "pixel", label: "Tracking pixel", hint: "Invisible image for documents & emails" },
  { value: "link", label: "Bait link", hint: "A clickable link planted in a repo or note" },
  { value: "file", label: "Decoy file", hint: "A named decoy you embed the pixel into" },
];

const LIST_POLL_MS = 5000;
const FEED_POLL_MS = 3000;

export function Dashboard({ initial }: { initial: Tripwire[] }) {
  const [tripwires, setTripwires] = useState<Tripwire[]>(initial);
  const [selectedId, setSelectedId] = useState<string | null>(initial[0]?.id ?? null);
  const [origin, setOrigin] = useState("");

  useEffect(() => setOrigin(window.location.origin), []);

  const refreshList = useCallback(async () => {
    const res = await fetch("/api/tripwires", { cache: "no-store" });
    const json = await res.json();
    if (json.success) setTripwires(json.data as Tripwire[]);
  }, []);

  useEffect(() => {
    const id = setInterval(refreshList, LIST_POLL_MS);
    return () => clearInterval(id);
  }, [refreshList]);

  const totalHits = tripwires.reduce((sum, t) => sum + t.hits, 0);
  const tripped = tripwires.filter((t) => t.hits > 0).length;
  const selected = tripwires.find((t) => t.id === selectedId) ?? null;

  function handleCreated(tripwire: Tripwire) {
    setTripwires((prev) => [tripwire, ...prev.filter((t) => t.id !== tripwire.id)]);
    setSelectedId(tripwire.id);
  }

  return (
    <div className="relative z-10 mx-auto w-full max-w-6xl px-5 py-8">
      <Header total={tripwires.length} tripped={tripped} totalHits={totalHits} />

      <div className="mt-8 grid gap-6 lg:grid-cols-[minmax(0,360px)_minmax(0,1fr)]">
        <div className="flex flex-col gap-6">
          <CreatePanel onCreated={handleCreated} />
          <HowItWorks />
        </div>

        <div className="flex flex-col gap-6">
          <TripwireList
            tripwires={tripwires}
            selectedId={selectedId}
            onSelect={setSelectedId}
          />
          {selected && <FeedPanel tripwire={selected} origin={origin} />}
        </div>
      </div>

      <Footer />
    </div>
  );
}

function Header({ total, tripped, totalHits }: { total: number; tripped: number; totalHits: number }) {
  return (
    <header className="flex flex-col gap-4 border-b border-[var(--color-line)] pb-6 sm:flex-row sm:items-end sm:justify-between">
      <div>
        <div className="flex items-center gap-2">
          <span className="dot dot-live" />
          <span className="eyebrow">Intrusion tripwire console</span>
        </div>
        <h1 className="mt-2 text-3xl font-semibold tracking-tight">
          Honey<span className="text-[var(--color-honey)]">drop</span>
        </h1>
        <p className="mt-1 max-w-xl text-sm text-[var(--color-muted)]">
          Plant invisible tripwires in your own files, repos, and credentials. The moment one is
          opened, you learn where, when, and on what device — so you know the instant your data leaks.
        </p>
      </div>
      <dl className="flex gap-6">
        <Stat label="Armed" value={total} />
        <Stat label="Tripped" value={tripped} accent={tripped > 0} />
        <Stat label="Total trips" value={totalHits} />
      </dl>
    </header>
  );
}

function Stat({ label, value, accent }: { label: string; value: number; accent?: boolean }) {
  return (
    <div>
      <dd
        className="mono text-2xl font-semibold"
        style={accent ? { color: "var(--color-alert)" } : undefined}
      >
        {value}
      </dd>
      <dt className="eyebrow mt-1">{label}</dt>
    </div>
  );
}

function CreatePanel({ onCreated }: { onCreated: (t: Tripwire) => void }) {
  const [label, setLabel] = useState("");
  const [kind, setKind] = useState<TripwireKind>("pixel");
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function submit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setBusy(true);
    try {
      const res = await fetch("/api/tripwires", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ label, kind, note }),
      });
      const json = await res.json();
      if (!json.success) {
        setError(json.error ?? "Failed to create tripwire.");
        return;
      }
      onCreated(json.data as Tripwire);
      setLabel("");
      setNote("");
    } catch {
      setError("Network error. Try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={submit} className="panel p-5">
      <h2 className="text-sm font-semibold uppercase tracking-wide text-[var(--color-muted)]">
        Arm a tripwire
      </h2>
      <div className="mt-4 flex flex-col gap-3">
        <label className="flex flex-col gap-1.5">
          <span className="eyebrow">Label</span>
          <input
            className="field"
            placeholder="Q3 salary spreadsheet"
            value={label}
            onChange={(e) => setLabel(e.target.value)}
            maxLength={120}
            required
          />
        </label>
        <label className="flex flex-col gap-1.5">
          <span className="eyebrow">Kind</span>
          <select className="field" value={kind} onChange={(e) => setKind(e.target.value as TripwireKind)}>
            {KINDS.map((k) => (
              <option key={k.value} value={k.value}>
                {k.label}
              </option>
            ))}
          </select>
          <span className="text-xs text-[var(--color-faint)]">
            {KINDS.find((k) => k.value === kind)?.hint}
          </span>
        </label>
        <label className="flex flex-col gap-1.5">
          <span className="eyebrow">Note (optional)</span>
          <input
            className="field"
            placeholder="Planted in the shared finance drive"
            value={note}
            onChange={(e) => setNote(e.target.value)}
            maxLength={280}
          />
        </label>
        {error && <p className="text-xs text-[var(--color-alert)]">{error}</p>}
        <button type="submit" className="btn btn-honey mt-1" disabled={busy || label.trim().length === 0}>
          {busy ? "Arming…" : "Arm tripwire"}
        </button>
      </div>
    </form>
  );
}

function HowItWorks() {
  const steps = [
    ["01", "Arm", "Name what you're protecting and arm a tripwire."],
    ["02", "Plant", "Drop the snippet into your own doc, repo, or email."],
    ["03", "Get alerted", "If anyone opens it, the trip appears here live."],
  ];
  return (
    <div className="panel p-5">
      <h2 className="eyebrow">How it works</h2>
      <ol className="mt-3 flex flex-col gap-3">
        {steps.map(([n, title, body]) => (
          <li key={n} className="flex gap-3">
            <span className="mono text-sm text-[var(--color-honey)]">{n}</span>
            <div>
              <p className="text-sm font-medium">{title}</p>
              <p className="text-xs text-[var(--color-muted)]">{body}</p>
            </div>
          </li>
        ))}
      </ol>
    </div>
  );
}

function TripwireList({
  tripwires,
  selectedId,
  onSelect,
}: {
  tripwires: Tripwire[];
  selectedId: string | null;
  onSelect: (id: string) => void;
}) {
  if (tripwires.length === 0) {
    return (
      <div className="panel flex flex-col items-center gap-2 p-10 text-center">
        <span className="dot dot-idle" />
        <p className="text-sm text-[var(--color-muted)]">No tripwires armed yet.</p>
        <p className="text-xs text-[var(--color-faint)]">Arm one on the left to start watching.</p>
      </div>
    );
  }

  return (
    <div className="panel divide-y divide-[var(--color-line)]">
      {tripwires.map((t) => {
        const isSelected = t.id === selectedId;
        const dotClass = t.hits > 0 ? "dot dot-alert" : "dot dot-live";
        return (
          <button
            key={t.id}
            type="button"
            onClick={() => onSelect(t.id)}
            className="flex w-full items-center gap-3 px-5 py-3.5 text-left transition-colors hover:bg-[var(--color-surface-2)]"
            style={isSelected ? { backgroundColor: "var(--color-surface-2)" } : undefined}
            aria-pressed={isSelected}
          >
            <span className={dotClass} />
            <span className="min-w-0 flex-1">
              <span className="block truncate text-sm font-medium">{t.label}</span>
              <span className="mono block truncate text-xs text-[var(--color-faint)]">
                /t/{t.id} · {t.lastSeenAt ? `last trip ${relativeTime(t.lastSeenAt)}` : "no trips yet"}
              </span>
            </span>
            <span className="chip shrink-0">{t.kind}</span>
            <span
              className="mono shrink-0 text-sm"
              style={{ color: t.hits > 0 ? "var(--color-alert)" : "var(--color-faint)" }}
            >
              {t.hits} {t.hits === 1 ? "trip" : "trips"}
            </span>
          </button>
        );
      })}
    </div>
  );
}

function FeedPanel({ tripwire, origin }: { tripwire: Tripwire; origin: string }) {
  const [trips, setTrips] = useState<Trip[]>([]);
  const seen = useRef<Set<string>>(new Set());
  const [copied, setCopied] = useState<string | null>(null);

  const pixelUrl = origin ? `${origin}/t/${tripwire.id}.gif` : `/t/${tripwire.id}.gif`;
  const snippet = `<img src="${pixelUrl}" width="1" height="1" alt="" />`;

  // Reset when switching tripwires.
  useEffect(() => {
    seen.current = new Set();
    setTrips([]);
  }, [tripwire.id]);

  useEffect(() => {
    let active = true;
    async function poll() {
      const res = await fetch(`/api/tripwires/${tripwire.id}`, { cache: "no-store" });
      const json = await res.json();
      if (active && json.success) setTrips(json.data.trips as Trip[]);
    }
    poll();
    const id = setInterval(poll, FEED_POLL_MS);
    return () => {
      active = false;
      clearInterval(id);
    };
  }, [tripwire.id]);

  async function copy(text: string, key: string) {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(key);
      setTimeout(() => setCopied(null), 1500);
    } catch {
      setCopied(null);
    }
  }

  return (
    <section className="panel p-5">
      <div className="flex items-start justify-between gap-4">
        <div>
          <h2 className="text-sm font-semibold">{tripwire.label}</h2>
          <p className="eyebrow mt-1">Live trip feed</p>
        </div>
        <span className="chip">
          <span className={tripwire.hits > 0 ? "dot dot-alert" : "dot dot-live"} />
          {tripwire.hits > 0 ? "Tripped" : "Armed"}
        </span>
      </div>

      <div className="mt-4 flex flex-col gap-2">
        <span className="eyebrow">Plant this in your own asset</span>
        <div className="flex items-center gap-2">
          <code className="mono flex-1 truncate rounded-md border border-[var(--color-line)] bg-[var(--color-bg)] px-3 py-2 text-xs">
            {snippet}
          </code>
          <button type="button" className="btn shrink-0" onClick={() => copy(snippet, "snippet")}>
            {copied === "snippet" ? "Copied" : "Copy"}
          </button>
        </div>
        <div className="flex items-center gap-2">
          <a
            className="mono flex-1 truncate text-xs text-[var(--color-honey)] underline"
            href={pixelUrl}
            target="_blank"
            rel="noopener noreferrer"
          >
            {pixelUrl}
          </a>
          <button type="button" className="btn shrink-0" onClick={() => copy(pixelUrl, "url")}>
            {copied === "url" ? "Copied" : "Copy URL"}
          </button>
        </div>
        <p className="text-xs text-[var(--color-faint)]">
          Tip: open that link in another tab — the trip shows up below within seconds.
        </p>
      </div>

      <div className="mt-5">
        <div className="grid grid-cols-[auto_1fr_1fr] gap-x-4 border-b border-[var(--color-line)] pb-2">
          <span className="eyebrow">When</span>
          <span className="eyebrow">Source IP</span>
          <span className="eyebrow">Device</span>
        </div>
        {trips.length === 0 ? (
          <p className="py-6 text-center text-sm text-[var(--color-muted)]">
            No trips yet. This tripwire is armed and watching.
          </p>
        ) : (
          <ul className="divide-y divide-[var(--color-line)]">
            {trips.map((trip) => {
              const key = `${trip.at}-${trip.ip}`;
              const isNew = !seen.current.has(key);
              seen.current.add(key);
              return (
                <li
                  key={key}
                  className={`grid grid-cols-[auto_1fr_1fr] items-center gap-x-4 py-2.5 text-sm ${isNew ? "trip-new" : ""}`}
                >
                  <span className="mono text-xs text-[var(--color-muted)]">{relativeTime(trip.at)}</span>
                  <span className="mono truncate">{trip.ip}</span>
                  <span className="truncate text-[var(--color-muted)]">{deviceLabel(trip.ua)}</span>
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </section>
  );
}

function Footer() {
  return (
    <footer className="mt-10 border-t border-[var(--color-line)] pt-5 text-xs text-[var(--color-faint)]">
      <p>
        Honeydrop is a <strong className="text-[var(--color-muted)]">defensive</strong> tool: plant
        tripwires only in assets you own or are authorized to monitor. It detects access to your own
        data — it is not for tracking other people.
      </p>
    </footer>
  );
}
