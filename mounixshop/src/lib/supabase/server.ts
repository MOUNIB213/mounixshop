
import { createServerClient } from "@supabase/ssr";
import { createClient } from "@supabase/supabase-js";
import { cookies } from "next/headers";
import { env, hasSupabase } from "../env";

/** User-scoped client (RLS applies). Null in demo mode. */
export async function supabaseServer() {
  if (!hasSupabase) return null;
  const cookieStore = await cookies();
  return createServerClient(env.supabaseUrl, env.supabaseAnonKey, {
    cookies: {
      getAll: () => cookieStore.getAll(),
      setAll: (list: { name: string; value: string; options?: Record<string, unknown> }[]) => {
        try { list.forEach(({ name, value, options }) => cookieStore.set(name, value, options as never)); }
        catch { /* read-only context (RSC) — middleware refreshes sessions */ }
      },
    },
  });
}
/** Service-role client: SERVER ONLY, bypasses RLS. Use after authz checks. */
export function supabaseAdmin() {
  if (!hasSupabase || !env.supabaseServiceKey) return null;
  return createClient(env.supabaseUrl, env.supabaseServiceKey, {
    auth: { autoRefreshToken: false, persistSession: false },
  });
}
