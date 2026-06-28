import type { NextRequest } from "next/server";
import { recordTrip } from "@/lib/tokens";
import { clientInfo } from "@/lib/request";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

// 1x1 transparent GIF — the tripwire payload embedded in a doc/email/page.
const PIXEL = Buffer.from(
  "R0lGODlhAQABAIAAAAAAAP///ywAAAAAAQABAAACAUwAOw==",
  "base64",
);

const PIXEL_HEADERS = {
  "Content-Type": "image/gif",
  "Content-Length": String(PIXEL.length),
  "Cache-Control": "no-store, no-cache, must-revalidate, proxy-revalidate, max-age=0",
  Pragma: "no-cache",
} as const;

/**
 * The tripwire trigger. Hitting this URL (e.g. an <img> in a planted document)
 * records a trip with the caller's IP / device, then returns a 1x1 pixel. Logging
 * never blocks the response, and unknown ids are silently ignored upstream.
 *
 * The token may carry a cosmetic extension (e.g. `abc123.gif`) so it looks like
 * an image to email and document clients — we strip it before lookup.
 */
export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ token: string }> },
): Promise<Response> {
  const { token } = await params;
  const id = token.replace(/\.(gif|png|jpg|jpeg)$/i, "");
  const { ip, ua, referer } = clientInfo(req.headers);

  try {
    await recordTrip({
      tripwireId: id,
      at: new Date().toISOString(),
      ip,
      ua,
      referer,
    });
  } catch {
    // Never let a logging failure break the pixel response.
  }

  return new Response(PIXEL, { headers: PIXEL_HEADERS });
}
