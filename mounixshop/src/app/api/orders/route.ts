
import { errorStatus, fail, ok } from "@/lib/api";
import { requireUser } from "@/lib/auth";
import { clientKey, rateLimit } from "@/lib/security";
import { createOrder, listOrders, presentOrder } from "@/lib/services/orders";
import { createOrderSchema } from "@/lib/validation";

export async function GET() {
  try {
    const user = await requireUser();
    return ok(listOrders(user));
  } catch (e) {
    const message = e instanceof Error ? e.message : "failed";
    return fail(message, errorStatus(message));
  }
}
export async function POST(req: Request) {
  if (!rateLimit(clientKey(req, "orders"), 20, 60000)) return fail("rate_limited", 429);
  const parsed = createOrderSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return fail("invalid_input", 422);
  try {
    const user = await requireUser();
    const order = await createOrder({ user, ...parsed.data });
    return ok(presentOrder(order, user), 201);
  } catch (e) {
    const message = e instanceof Error ? e.message : "order_failed";
    return fail(message, errorStatus(message));
  }
}
