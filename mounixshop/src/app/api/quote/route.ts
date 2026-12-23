
import { errorStatus, fail, ok } from "@/lib/api";
import { activeProvider } from "@/lib/providers/registry";
import { clientKey, rateLimit } from "@/lib/security";
import { getCatalog } from "@/lib/services/catalog";
import { couponDiscount, findCoupon } from "@/lib/services/coupons";
import { quoteSchema } from "@/lib/validation";
import { z } from "zod";

const schema = quoteSchema.extend({ couponCode: z.string().max(64).optional() });
export async function POST(req: Request) {
  if (!rateLimit(clientKey(req, "quote"), 60, 60000)) return fail("rate_limited", 429);
  const parsed = schema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return fail("invalid_input", 422);
  try {
    const { products } = await getCatalog();
    const product = products.find((p) => p.id === parsed.data.productId || p.providerProductId === parsed.data.productId);
    if (!product) return fail("product_not_found", 404);
    const quote = await activeProvider().quote(product.providerProductId, parsed.data.quantity);
    const discount = couponDiscount(findCoupon(parsed.data.couponCode), quote.totalCents);
    return ok({ ...quote, discountCents: quote.discountCents + discount, totalCents: quote.totalCents - discount });
  } catch (e) {
    const message = e instanceof Error ? e.message : "quote_failed";
    return fail(message, errorStatus(message));
  }
}
