"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { checkDashboardPassword } from "@/app/lib/dashboardPassword";
import { allowRequest } from "@/app/lib/rateLimit";
import {
  DASHBOARD_SESSION_COOKIE,
  createSessionCookieValue,
} from "@/app/lib/dashboardAuth";

export type LoginState = { error?: string } | undefined;

export async function signIn(
  _prevState: LoginState,
  formData: FormData
): Promise<LoginState> {
  const password = formData.get("password");

  if (typeof password !== "string" || !password) {
    return { error: "Enter your password." };
  }

  if (!(await allowRequest("login", 10, 15 * 60_000))) {
    return { error: "Too many attempts. Wait 15 minutes and try again." };
  }

  try {
    if (!(await checkDashboardPassword(password))) return { error: "Incorrect password." };
  } catch (error) {
    console.error(error);
    return { error: "The database couldn't be reached. Try again in a moment." };
  }

  const cookieStore = await cookies();
  cookieStore.set(DASHBOARD_SESSION_COOKIE, await createSessionCookieValue(), {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: 60 * 60, // 1 hour
  });

  redirect("/dashboard");
}
