
import { errorStatus, fail, ok } from "@/lib/api";
import { requireUser } from "@/lib/auth";
import { clientKey, rateLimit } from "@/lib/security";
import { store } from "@/lib/store";
import { manualPaymentSchema } from "@/lib/validation";
import type { PaymentRecord } from "@/lib/types";

/** Manual deposit: creates a pending payment for admin review of proof. */
export async function POST(req: Request) {
  if (!rateLimit(clientKey(req, "manual-pay"), 10, 60000)) return fail("rate_limited", 429);
  const parsed = manualPaymentSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return fail("invalid_input", 422);
  try {
    const user = await requireUser();
    const payment: PaymentRecord = {
      id: crypto.randomUUID(), userId: user.id, userEmail: user.email,
      method: parsed.data.method, amountCents: parsed.data.amountCents,
      currency: "USD", proofName: parsed.data.proofName,
      status: "pending", createdAt: new Date().toISOString(),
    };
    store.payments.unshift(payment);
    return ok(payment, 201);
  } catch (e) {
    const message = e instanceof Error ? e.message : "failed";
    return fail(message, errorStatus(message));
  }
}
export async function GET() {
  try {
    const user = await requireUser();
    return ok(store.payments.filter((p) => user.role === "admin" || p.userId === user.id));
  } catch (e) {
    const message = e instanceof Error ? e.message : "failed";
    return fail(message, errorStatus(message));
  }
}
