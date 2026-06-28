// Core domain types for Honeydrop — defensive leak tripwires.

/** How a tripwire is meant to be planted. */
export type TripwireKind = "pixel" | "link" | "file";

/**
 * A tripwire (honeytoken): a unique trigger you plant in your OWN asset
 * (a document, a repo, an email). When it is opened, it phones home and we
 * record a trip — telling you your data was accessed where it shouldn't be.
 */
export interface Tripwire {
  id: string;
  label: string;
  kind: TripwireKind;
  note?: string;
  createdAt: string; // ISO timestamp
  hits: number; // denormalized trip counter
  lastSeenAt?: string; // ISO timestamp of most recent trip
}

/** A single recorded access ("trip") of a tripwire. */
export interface Trip {
  tripwireId: string;
  at: string; // ISO timestamp
  ip: string;
  ua: string;
  referer?: string;
}
