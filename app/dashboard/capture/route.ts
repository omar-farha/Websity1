import { lookup } from "node:dns/promises";
import { BlockList, isIPv4 } from "node:net";
import { cookies } from "next/headers";
import { DASHBOARD_SESSION_COOKIE, isValidSessionCookie } from "@/app/lib/dashboardAuth";
import { photograph, SiteError } from "@/app/lib/photograph";
import { allowRequest } from "@/app/lib/rateLimit";
import { webAddress } from "@/app/lib/webAddress";

// Opens a website in a real browser on the server and returns pictures of it.
export const maxDuration = 60;
export const dynamic = "force-dynamic";

const inside = new BlockList();
for (const [net, bits] of [["0.0.0.0", 8], ["10.0.0.0", 8], ["100.64.0.0", 10], ["127.0.0.0", 8], ["169.254.0.0", 16], ["172.16.0.0", 12], ["192.168.0.0", 16], ["224.0.0.0", 3]] as const) inside.addSubnet(net, bits);
for (const [net, bits] of [["::", 127], ["fc00::", 7], ["fe80::", 10]] as const) inside.addSubnet(net, bits, "ipv6");

const say = (error: string, status: number) => Response.json({ error }, { status });

export async function POST(request: Request) {
  if (!(await isValidSessionCookie((await cookies()).get(DASHBOARD_SESSION_COOKIE)?.value))) return say("Your session has expired. Sign in again.", 401);
  // a form on another website can't send this type
  if (!request.headers.get("content-type")?.startsWith("application/json")) return say("Bad request.", 415);
  if (!(await allowRequest("capture", 40, 10 * 60_000))) return say("That's a lot of pictures in a row. Wait ten minutes, or upload them yourself.", 429);

  const body = (await request.json().catch(() => null)) as { url?: unknown; screen?: unknown } | null;
  const url = typeof body?.url === "string" ? webAddress(body.url.trim()) : null;
  if (!url) return say("That link isn't a website address. It should look like https://example.com", 400);
  const places = await lookup(url.hostname, { all: true }).catch(() => []);
  if (!places.length) return say("No website was found at that link. Check the spelling.", 400);
  if (places.some(({ address }) => inside.check(address, isIPv4(address) ? "ipv4" : "ipv6"))) return say("That link isn't a public website.", 400);

  try {
    return Response.json({ pictures: await photograph(url.href, body?.screen === "phone") });
  } catch (error) {
    console.error("Couldn't photograph a website:", error);
    if (error instanceof SiteError) return say(`The website answered with an error (${error.status}), so there is nothing to photograph. Upload the pictures yourself.`, 502);
    return say("The website couldn't be photographed. Try again, or upload the pictures yourself.", 502);
  }
}
