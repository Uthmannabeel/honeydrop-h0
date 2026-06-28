import { fail, ok, parseKind, requireText } from "@/lib/api";
import { createTripwire, listTripwires } from "@/lib/tokens";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(): Promise<Response> {
  try {
    const tripwires = await listTripwires(50);
    return ok(tripwires);
  } catch (error: unknown) {
    return fail(message(error, "Could not load tripwires."), 500);
  }
}

export async function POST(req: Request): Promise<Response> {
  try {
    const body: unknown = await req.json();
    const fields = body as Record<string, unknown>;

    const label = requireText(fields.label);
    if (!label) return fail("A label is required (1-120 characters).");

    const note = typeof fields.note === "string" ? requireText(fields.note, 280) ?? undefined : undefined;
    const kind = parseKind(fields.kind);

    const tripwire = await createTripwire({ label, kind, note });
    return ok(tripwire);
  } catch (error: unknown) {
    return fail(message(error, "Could not create tripwire."), 500);
  }
}

function message(error: unknown, fallback: string): string {
  return error instanceof Error ? error.message : fallback;
}
