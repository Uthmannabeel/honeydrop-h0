/** Best-effort client info from request headers (works behind Vercel's proxy). */
export interface ClientInfo {
  ip: string;
  ua: string;
  referer?: string;
}

export function clientInfo(headers: Headers): ClientInfo {
  const forwarded = headers.get("x-forwarded-for") ?? "";
  const ip =
    forwarded.split(",")[0]?.trim() ||
    headers.get("x-real-ip") ||
    "unknown";
  const ua = headers.get("user-agent") ?? "unknown";
  const referer = headers.get("referer") ?? undefined;
  return { ip, ua, referer };
}
