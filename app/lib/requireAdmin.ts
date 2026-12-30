import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { DASHBOARD_SESSION_COOKIE, isValidSessionCookie } from "./dashboardAuth";

/** Sends anyone who isn't signed in to the login page. Middleware already
 * guards /dashboard, but server actions can be called directly, so each one
 * checks for itself. */
export async function requireAdmin(): Promise<void> {
  const cookie = (await cookies()).get(DASHBOARD_SESSION_COOKIE)?.value;
  if (!(await isValidSessionCookie(cookie))) redirect("/dashboard/login");
}
