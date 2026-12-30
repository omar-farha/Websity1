import { headers } from "next/headers";

// Per-instance memory: it resets on redeploys and isn't shared between
// serverless instances, but it stops a single visitor hammering a form
// without adding a database write to every request.
const hits = new Map<string, number[]>();

/** False once the same visitor has used `action` more than `limit` times. */
export async function allowRequest(action: string, limit: number, windowMs: number): Promise<boolean> {
  const list = await headers();
  const ip = list.get("x-real-ip") ?? list.get("x-forwarded-for")?.split(",")[0].trim() ?? "unknown";
  const key = `${action}:${ip}`;
  const now = Date.now();
  const recent = (hits.get(key) ?? []).filter((t) => now - t < windowMs);
  if (recent.length >= limit) return false;
  recent.push(now);
  hits.set(key, recent);
  if (hits.size > 5000) hits.delete(hits.keys().next().value as string);
  return true;
}
