import type { Trip, Tripwire } from "./types";

/**
 * Storage-agnostic Honeydrop store (Repository pattern). Business logic depends
 * only on this interface; concrete backends (local JSON vs DynamoDB) are swapped
 * via getStore() with no call-site changes.
 */
export interface HoneydropStore {
  createTripwire(tripwire: Tripwire): Promise<void>;
  getTripwire(id: string): Promise<Tripwire | null>;
  listTripwires(limit: number): Promise<Tripwire[]>;
  /**
   * Record a trip against an EXISTING tripwire: append the event and bump the
   * counter. Returns the updated tripwire, or null if the id does not exist
   * (so hits on bogus/expired ids are ignored instead of creating phantoms).
   */
  recordTrip(trip: Trip): Promise<Tripwire | null>;
  listTrips(tripwireId: string, limit: number): Promise<Trip[]>;
}

let cached: HoneydropStore | null = null;

/**
 * Resolve the active store. Uses DynamoDB when DATA_BACKEND=dynamodb (or a
 * DYNAMODB_TABLE is configured), otherwise a local JSON file for zero-setup dev.
 */
export async function getStore(): Promise<HoneydropStore> {
  if (cached) return cached;

  const backend =
    process.env.DATA_BACKEND ?? (process.env.DYNAMODB_TABLE ? "dynamodb" : "local");

  if (backend === "dynamodb") {
    const { DynamoStore } = await import("./dynamo-store");
    cached = new DynamoStore();
  } else {
    const { LocalStore } = await import("./local-store");
    cached = new LocalStore();
  }
  return cached;
}
