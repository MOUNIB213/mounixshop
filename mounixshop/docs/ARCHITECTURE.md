# MounixShop Architecture

- **Storefront**: Next.js 16 App Router, `[locale]` segment (ar RTL default, en LTR),
  Tailwind 4, Lucide icons, GSAP ScrollTrigger parallax on generated imagery,
  reduced-motion respected, skeleton loading, server-rendered catalog (5-min cache).
- **Providers**: `ProviderAdapter` contract; GoodKey v1 first, Demo fallback,
  registry picks first configured. New suppliers = one class + one registry line.
- **Orders**: server quote → coupon → wallet debit (ledger) → provider order with
  stable `request_id` idempotency → encrypted delivery → owner-only reveal;
  provider failure auto-refunds to wallet. Manual/gateway orders wait for
  verified payment (admin approval / signed webhook) before fulfilment.
- **Wallet**: append-only ledger; Postgres `wallet_apply()` is atomic with row
  lock and insufficient-funds guard; demo mirrors the same rules in memory.
- **Security**: server-only secrets, Zod validation, rate limits, AES-256-GCM
  delivery encryption, HMAC webhook verification with replay protection,
  RLS on every table, admin audit log.
