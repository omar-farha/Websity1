import { createHash, randomBytes, scrypt, timingSafeEqual } from "node:crypto";
import { promisify } from "node:util";
import { createAdminClient } from "@/app/lib/supabase/admin";
import { isMissingTable } from "./settings";

const derive = promisify(scrypt) as (password: string, salt: Buffer, length: number) => Promise<Buffer>;

export async function hashPassword(password: string) {
  const salt = randomBytes(16);
  return `scrypt:${salt.toString("hex")}:${(await derive(password, salt, 64)).toString("hex")}`;
}

async function matchesHash(password: string, stored: string) {
  const [, salt, hash] = stored.split(":");
  const expected = Buffer.from(hash ?? "", "hex");
  if (expected.length !== 64) return false;
  return timingSafeEqual(expected, await derive(password, Buffer.from(salt, "hex"), 64));
}

/** A password changed in the dashboard replaces the one in the environment.
 * If the database can't be read, nobody gets in on the old one. */
export async function checkDashboardPassword(password: string): Promise<boolean> {
  const { data, error } = await createAdminClient()
    .from("dashboard_credentials")
    .select("password_hash")
    .eq("id", 1)
    .maybeSingle();
  if (error && !isMissingTable(error)) throw new Error(`Password check failed: ${error.message}`);
  if (data) return matchesHash(password, data.password_hash as string);

  const fallback = process.env.DASHBOARD_PASSWORD;
  if (!fallback) return false;
  const digest = (s: string) => createHash("sha256").update(s).digest();
  return timingSafeEqual(digest(password), digest(fallback));
}
