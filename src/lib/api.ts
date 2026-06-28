import type { TripwireKind } from "./types";

export interface ApiResponse<T> {
  success: boolean;
  data?: T;
  error?: string;
}

const VALID_KINDS: ReadonlySet<TripwireKind> = new Set(["pixel", "link", "file"]);

export function ok<T>(data: T): Response {
  return Response.json({ success: true, data } satisfies ApiResponse<T>);
}

export function fail(error: string, status = 400): Response {
  return Response.json({ success: false, error } satisfies ApiResponse<never>, { status });
}

/** Validate a required, length-bounded text field. */
export function requireText(value: unknown, max = 120): string | null {
  if (typeof value !== "string") return null;
  const trimmed = value.trim();
  if (trimmed.length === 0 || trimmed.length > max) return null;
  return trimmed;
}

export function parseKind(value: unknown): TripwireKind {
  return typeof value === "string" && VALID_KINDS.has(value as TripwireKind)
    ? (value as TripwireKind)
    : "pixel";
}
