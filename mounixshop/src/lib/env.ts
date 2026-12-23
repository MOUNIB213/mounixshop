
export const env = {
  supabaseUrl: process.env.NEXT_PUBLIC_SUPABASE_URL ?? "",
  supabaseAnonKey: process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? "",
  supabaseServiceKey: process.env.SUPABASE_SERVICE_ROLE_KEY ?? "",
  goodkeyBaseUrl: (process.env.GOODKEY_API_BASE_URL ?? "").replace(/\/$/, ""),
  goodkeyApiKey: process.env.GOODKEY_API_KEY ?? "",
  marginPercent: Number(process.env.STORE_MARGIN_PERCENT ?? 15),
  currency: process.env.STORE_CURRENCY ?? "USD",
  deliveryKey: process.env.DELIVERY_ENCRYPTION_KEY ?? "",
  webhookSecret: process.env.PAYMENT_WEBHOOK_SECRET ?? "",
  siteUrl: process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000",
};
export const hasSupabase = Boolean(env.supabaseUrl && env.supabaseAnonKey);
export const hasGoodKey = Boolean(env.goodkeyBaseUrl && env.goodkeyApiKey && !env.goodkeyBaseUrl.includes("example"));
export const isDemoMode = !hasSupabase || !hasGoodKey;
export function applyMargin(providerPriceCents: number): number {
  return Math.ceil(providerPriceCents * (1 + env.marginPercent / 100));
}
