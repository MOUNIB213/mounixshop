
"use client";
import { createBrowserClient } from "@supabase/ssr";
import { env, hasSupabase } from "../env";
export function supabaseBrowser() {
  if (!hasSupabase) return null;
  return createBrowserClient(env.supabaseUrl, env.supabaseAnonKey);
}
