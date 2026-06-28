import type { NextRequest } from "next/server";
import { fail, ok } from "@/lib/api";
import { getTripwire, listTrips } from "@/lib/tokens";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** Returns a tripwire and its recent trips — polled by the live dashboard feed. */
export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> },
): Promise<Response> {
  try {
    const { id } = await params;
    const tripwire = await getTripwire(id);
    if (!tripwire) return fail("Tripwire not found.", 404);

    const trips = await listTrips(id, 100);
    return ok({ tripwire, trips });
  } catch (error: unknown) {
    const msg = error instanceof Error ? error.message : "Could not load tripwire.";
    return fail(msg, 500);
  }
}
