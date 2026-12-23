
import { fail, ok } from "@/lib/api";
import { verifyWebhookSignature } from "@/lib/security";
import { store } from "@/lib/store";
import { notify } from "@/lib/services/notifications";
import { walletApply } from "@/lib/services/wallet";

/**
 * Online-gateway webhook. Trust rules:
 * - HMAC signature must verify (PAYMENT_WEBHOOK_SECRET).
 * - Event id processed once (idempotent; replays are ignored).
 * - A browser redirect to a success page is NEVER proof of payment.
 * Adapt the payload field names to the chosen gateway's docs.
 */
export async function POST(req: Request) {
  const raw = await req.text();
  const signature = req.headers.get("x-payment-signature") ?? req.headers.get("stripe-signature");
  if (!verifyWebhookSignature(raw, signature)) return fail("invalid_signature", 401);
  let event: { id?: string; type?: string; data?: Record<string, unknown> };
  try { event = JSON.parse(raw); } catch { return fail("invalid_json", 422); }
  if (!event.id || store.processedWebhooks.has(event.id)) return ok({ duplicate: true });
  store.processedWebhooks.add(event.id);

  if (event.type === "payment.succeeded" || event.type === "checkout.session.completed") {
    const userId = String(event.data?.user_id ?? "");
    const amountCents = Number(event.data?.amount_cents ?? 0);
    if (userId && amountCents > 0) {
      await walletApply({
        userId, type: "deposit", amountCents,
        reference: `gateway:${event.id}`, note: "Online gateway deposit",
      });
      await notify(userId, "deposit_approved");
    }
  }
  return ok({ received: true });
}
