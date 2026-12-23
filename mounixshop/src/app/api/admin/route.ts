
import { errorStatus, fail, ok } from "@/lib/api";
import { requireAdmin } from "@/lib/auth";
import { allProviders } from "@/lib/providers/registry";
import { logAdmin, store } from "@/lib/store";
import { getCatalog } from "@/lib/services/catalog";
import { fulfilOrder, rawOrder } from "@/lib/services/orders";
import { notify } from "@/lib/services/notifications";
import { walletApply } from "@/lib/services/wallet";
import { z } from "zod";

/** Admin overview + actions (payment review, refund, fulfil, product visibility). */
export async function GET() {
  try {
    await requireAdmin();
    const { products, categories } = await getCatalog();
    const orders = store.orders;
    const delivered = orders.filter((o) => o.status === "delivered");
    return ok({
      stats: {
        salesCents: delivered.reduce((s, o) => s + o.totalCents, 0),
        orders: orders.length,
        processing: orders.filter((o) => o.status === "processing" || o.status === "pending").length,
        delivered: delivered.length,
        failed: orders.filter((o) => o.status === "failed" || o.status === "refunded").length,
        customers: new Set(orders.map((o) => o.userId)).size,
        pendingPayments: store.payments.filter((p) => p.status === "pending").length,
      },
      products, categories,
      orders: orders.map((o) => ({ ...o, delivery: o.delivery.map((d) => ({ ...d, value: "••••••••" })) })),
      payments: store.payments,
      coupons: store.coupons,
      logs: store.adminLogs.slice(0, 50),
      providers: allProviders(),
    });
  } catch (e) {
    const message = e instanceof Error ? e.message : "failed";
    return fail(message, errorStatus(message));
  }
}

const actionSchema = z.discriminatedUnion("action", [
  z.object({ action: z.literal("payment.approve"), paymentId: z.string() }),
  z.object({ action: z.literal("payment.reject"), paymentId: z.string() }),
  z.object({ action: z.literal("order.fulfil"), orderId: z.string() }),
  z.object({ action: z.literal("order.refund"), orderId: z.string() }),
  z.object({ action: z.literal("product.visibility"), productId: z.string(), visible: z.boolean() }),
  z.object({ action: z.literal("product.price"), productId: z.string(), priceCents: z.number().int().positive() }),
  z.object({ action: z.literal("wallet.adjust"), userId: z.string(), amountCents: z.number().int(), note: z.string().max(200) }),
]);
export async function POST(req: Request) {
  const parsed = actionSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return fail("invalid_input", 422);
  try {
    const admin = await requireAdmin();
    const data = parsed.data;
    if (data.action === "payment.approve" || data.action === "payment.reject") {
      const payment = store.payments.find((p) => p.id === data.paymentId);
      if (!payment || payment.status !== "pending") return fail("payment_not_found", 404);
      payment.status = data.action === "payment.approve" ? "approved" : "rejected";
      if (payment.status === "approved") {
        await walletApply({ userId: payment.userId, type: "deposit", amountCents: payment.amountCents, reference: `manual:${payment.id}`, note: `Manual payment via ${payment.method}` });
        await notify(payment.userId, "deposit_approved");
      }
    } else if (data.action === "order.fulfil") {
      const order = rawOrder(data.orderId);
      if (!order) return fail("order_not_found", 404);
      await fulfilOrder(order);
    } else if (data.action === "order.refund") {
      const order = rawOrder(data.orderId);
      if (!order || order.status === "refunded") return fail("order_not_found", 404);
      await walletApply({ userId: order.userId, type: "refund", amountCents: order.totalCents, reference: order.publicId, note: "Admin refund" });
      order.status = "refunded";
      order.history.push({ status: "refunded", at: new Date().toISOString(), note: `by ${admin.email}` });
      await notify(order.userId, "refunded");
    } else if (data.action === "product.visibility" || data.action === "product.price") {
      const current = store.productOverrides.get(data.productId) ?? {};
      store.productOverrides.set(data.productId, data.action === "product.visibility"
        ? { ...current, visible: data.visible } : { ...current, priceCents: data.priceCents });
    } else if (data.action === "wallet.adjust") {
      await walletApply({ userId: data.userId, type: "adjustment", amountCents: data.amountCents, reference: `admin:${admin.email}`, note: data.note });
    }
    logAdmin(admin.email, data.action, JSON.stringify(data));
    return ok({ done: true });
  } catch (e) {
    const message = e instanceof Error ? e.message : "failed";
    return fail(message, errorStatus(message));
  }
}
