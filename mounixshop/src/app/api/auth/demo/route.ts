
import { fail, ok } from "@/lib/api";
import { clearDemoSession, setDemoSession } from "@/lib/auth";
import { hasSupabase } from "@/lib/env";
import { clientKey, rateLimit } from "@/lib/security";
import { authSchema } from "@/lib/validation";

/** Demo-mode session only. Disabled automatically once Supabase is configured. */
export async function POST(req: Request) {
  if (hasSupabase) return fail("demo_disabled", 403);
  if (!rateLimit(clientKey(req, "auth"), 20, 60000)) return fail("rate_limited", 429);
  const parsed = authSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return fail("invalid_input", 422);
  await setDemoSession(parsed.data.email.toLowerCase(), parsed.data.name ?? "");
  return ok({ email: parsed.data.email.toLowerCase() });
}
export async function DELETE() {
  await clearDemoSession();
  return ok({ signedOut: true });
}
