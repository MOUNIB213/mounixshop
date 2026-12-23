
import { cookies } from "next/headers";
import { hasSupabase } from "./env";
import { supabaseServer } from "./supabase/server";
import type { SessionUser } from "./types";

const DEMO_COOKIE = "mounix_demo_user";

/**
 * Current user. Production: Supabase Auth session + profiles.role.
 * Demo mode (no Supabase keys): a local cookie session so every flow
 * can be previewed. Demo admin = admin@mounixshop.local.
 */
export async function currentUser(): Promise<SessionUser | null> {
  if (hasSupabase) {
    const supabase = await supabaseServer();
    if (!supabase) return null;
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return null;
    const { data: profile } = await supabase
      .from("profiles").select("full_name, role, suspended").eq("id", user.id).single();
    if (profile?.suspended) return null;
    return {
      id: user.id, email: user.email ?? "",
      name: profile?.full_name ?? user.email ?? "",
      role: profile?.role === "admin" ? "admin" : "customer", demo: false,
    };
  }
  const raw = (await cookies()).get(DEMO_COOKIE)?.value;
  if (!raw) return null;
  try {
    const parsed = JSON.parse(decodeURIComponent(raw)) as { email: string; name: string };
    return {
      id: `demo-${parsed.email}`, email: parsed.email, name: parsed.name || parsed.email,
      role: parsed.email === "admin@mounixshop.local" ? "admin" : "customer", demo: true,
    };
  } catch { return null; }
}

export async function setDemoSession(email: string, name: string) {
  (await cookies()).set(DEMO_COOKIE, encodeURIComponent(JSON.stringify({ email, name })), {
    httpOnly: true, sameSite: "lax", path: "/", maxAge: 60 * 60 * 24 * 30,
  });
}
export async function clearDemoSession() {
  (await cookies()).delete(DEMO_COOKIE);
}
export async function requireUser(): Promise<SessionUser> {
  const user = await currentUser();
  if (!user) throw new Error("unauthorized");
  return user;
}
export async function requireAdmin(): Promise<SessionUser> {
  const user = await requireUser();
  if (user.role !== "admin") throw new Error("forbidden");
  return user;
}
