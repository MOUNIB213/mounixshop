
import { errorStatus, fail, ok } from "@/lib/api";
import { requireAdmin } from "@/lib/auth";
import { activeProvider } from "@/lib/providers/registry";
import { logAdmin, store } from "@/lib/store";
import { couponSchema } from "@/lib/validation";

export async function GET() {
  // Public view hides usage internals; provider coupons merged when configured.
  let providerCoupons: unknown[] = [];
  try { providerCoupons = await activeProvider().listCoupons(); } catch { providerCoupons = []; }
  const internal = store.coupons.map(({ code, kind, value, minOrderCents, endsAt, active }) =>
    ({ code, kind, value, minOrderCents, endsAt, active }));
  return ok({ internal, provider: providerCoupons });
}
export async function POST(req: Request) {
  const parsed = couponSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return fail("invalid_input", 422);
  try {
    const admin = await requireAdmin();
    const data = parsed.data;
    const coupon = data.source === "provider"
      ? await activeProvider().createCoupon({ ...data, code: data.code.toUpperCase() })
      : {
          code: data.code.toUpperCase(), kind: data.kind, value: data.value,
          minOrderCents: data.minOrderCents, maxDiscountCents: data.maxDiscountCents,
          startsAt: new Date().toISOString(),
          endsAt: data.endsAt ?? new Date(Date.now() + 30 * 86400000).toISOString(),
          usageLimit: data.usageLimit, usedCount: 0, active: true, source: "internal" as const,
        };
    if (data.source === "internal") store.coupons.unshift(coupon);
    logAdmin(admin.email, "coupon.create", coupon.code);
    return ok(coupon, 201);
  } catch (e) {
    const message = e instanceof Error ? e.message : "failed";
    return fail(message, errorStatus(message));
  }
}
