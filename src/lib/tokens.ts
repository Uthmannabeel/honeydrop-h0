import { nanoid } from "nanoid";
import { getStore } from "./store";
import type { Trip, Tripwire, TripwireKind } from "./types";

export interface CreateTripwireInput {
  label: string;
  kind: TripwireKind;
  note?: string;
}

/** Create a new tripwire with a fresh public id. */
export async function createTripwire(input: CreateTripwireInput): Promise<Tripwire> {
  const store = await getStore();
  const tripwire: Tripwire = {
    id: nanoid(10),
    label: input.label,
    kind: input.kind,
    note: input.note,
    createdAt: new Date().toISOString(),
    hits: 0,
  };
  await store.createTripwire(tripwire);
  return tripwire;
}

/** Record an access of a tripwire. Returns the updated tripwire, or null if unknown. */
export async function recordTrip(trip: Trip): Promise<Tripwire | null> {
  const store = await getStore();
  return store.recordTrip(trip);
}

export async function getTripwire(id: string): Promise<Tripwire | null> {
  const store = await getStore();
  return store.getTripwire(id);
}

export async function listTripwires(limit = 50): Promise<Tripwire[]> {
  const store = await getStore();
  return store.listTripwires(limit);
}

export async function listTrips(tripwireId: string, limit = 100): Promise<Trip[]> {
  const store = await getStore();
  return store.listTrips(tripwireId, limit);
}
