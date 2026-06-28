import { promises as fs } from "node:fs";
import path from "node:path";
import type { Trip, Tripwire } from "./types";
import type { HoneydropStore } from "./store";

const DATA_FILE = path.join(process.cwd(), ".data", "honeydrop.json");

interface Db {
  tripwires: Tripwire[];
  trips: Trip[];
}

/**
 * File-backed store for local development — mirrors DynamoStore semantics so the
 * app behaves identically with zero cloud setup. Not for production (Vercel's
 * filesystem is read-only); use DynamoDB there.
 */
export class LocalStore implements HoneydropStore {
  async createTripwire(tripwire: Tripwire): Promise<void> {
    const db = await read();
    const next: Db = {
      ...db,
      tripwires: [tripwire, ...db.tripwires.filter((t) => t.id !== tripwire.id)],
    };
    await write(next);
  }

  async getTripwire(id: string): Promise<Tripwire | null> {
    const db = await read();
    return db.tripwires.find((t) => t.id === id) ?? null;
  }

  async listTripwires(limit: number): Promise<Tripwire[]> {
    const db = await read();
    return db.tripwires
      .slice()
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
      .slice(0, limit);
  }

  async recordTrip(trip: Trip): Promise<Tripwire | null> {
    const db = await read();
    const index = db.tripwires.findIndex((t) => t.id === trip.tripwireId);
    if (index === -1) return null; // unknown tripwire → ignore

    const existing = db.tripwires[index];
    const updated: Tripwire = {
      ...existing,
      hits: existing.hits + 1,
      lastSeenAt: trip.at,
    };
    const tripwires = db.tripwires.slice();
    tripwires[index] = updated;

    await write({ tripwires, trips: [trip, ...db.trips] });
    return updated;
  }

  async listTrips(tripwireId: string, limit: number): Promise<Trip[]> {
    const db = await read();
    return db.trips
      .filter((t) => t.tripwireId === tripwireId)
      .sort((a, b) => b.at.localeCompare(a.at))
      .slice(0, limit);
  }
}

async function read(): Promise<Db> {
  try {
    const raw = await fs.readFile(DATA_FILE, "utf8");
    const parsed = JSON.parse(raw) as Partial<Db>;
    return { tripwires: parsed.tripwires ?? [], trips: parsed.trips ?? [] };
  } catch {
    return { tripwires: [], trips: [] };
  }
}

async function write(db: Db): Promise<void> {
  await fs.mkdir(path.dirname(DATA_FILE), { recursive: true });
  await fs.writeFile(DATA_FILE, JSON.stringify(db, null, 2), "utf8");
}
