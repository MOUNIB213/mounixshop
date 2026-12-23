
import { errorStatus, fail, ok } from "@/lib/api";
import { requireUser } from "@/lib/auth";
import { getOrder } from "@/lib/services/orders";

export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const user = await requireUser();
    const order = getOrder((await params).id, user);
    if (!order) return fail("order_not_found", 404);
    return ok(order);
  } catch (e) {
    const message = e instanceof Error ? e.message : "failed";
    return fail(message, errorStatus(message));
  }
}
