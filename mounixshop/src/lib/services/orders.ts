
import { hasSupabase } from "../env";
import { activeProvider } from "../providers/registry";
import { decryptDelivery, encryptDelivery } from "../security";
import { store } from "../store";
import { supabaseAdmin } from "../supabase/server";
import type { Order, SessionUser } from "../types";
import { getCatalog } from "./catalog";
import { consumeCoupon, couponDiscount, findCoupon } from "./coupons";
import { notify } from "./notifications";
import { walletApply } from "./wallet";

/**
 * Order engine. Server-side prices only (fresh provider quote per item),
 * stable request_id idempotency, wallet debit before fulfilment,
 * automatic refund on provider failure, encrypted delivery at rest.
 */
export async function createOrder(input: {
  user: SessionUser;
  items: { productId: string; quantity: number }[];
  couponCode?: string;
  paymentMethod: "wallet" | "manual" | "gateway";
  requestId: string;
}): Promise<Order> {
  // Idempotency: same request_id returns the original order.
  const existing = store.orders.find((o) => o.requestId === input.requestId && o.userId === input.user.id);
  if (existing) return existing;

  const { products } = await getCatalog();
  const provider = activeProvider();
  const lines = [];
  let subtotal = 0;
  for (const item of input.items) {
    const product = products.find((p) => p.id === item.productId || p.providerProductId === item.productId);
    if (!product) throw new Error("product_not_found");
    if (!product.available) throw new Error("product_unavailable");
    const quote = await provider.quote(product.providerProductId, item.quantity);
    if (!quote.available) throw new Error("product_unavailable");
    lines.push({ product, quote });
    subtotal += quote.totalCents;
  }
  const coupon = findCoupon(input.couponCode);
  const discount = couponDiscount(coupon, subtotal);
  const total = subtotal - discount;
  const currency = lines[0]?.quote.currency ?? "USD";

  const order: Order = {
    id: crypto.randomUUID(),
    publicId: `MX-${Date.now().toString(36).toUpperCase()}-${Math.random().toString(36).slice(2, 6).toUpperCase()}`,
    userId: input.user.id, userEmail: input.user.email,
    status: "pending",
    items: lines.map(({ product, quote }) => ({
      productId: product.id, nameAr: product.nameAr, nameEn: product.nameEn,
      quantity: quote.quantity, unitPriceCents: quote.unitPriceCents,
    })),
    totalCents: total, discountCents: discount, currency,
    couponCode: coupon?.code, requestId: input.requestId,
    delivery: [], createdAt: new Date().toISOString(),
    history: [{ status: "pending", at: new Date().toISOString() }],
  };
  store.orders.unshift(order);
  await notify(input.user.id, "order_created");

  if (input.paymentMethod !== "wallet") {
    // Manual/gateway: order waits for verified payment (admin approval
    // or signed webhook), then fulfilOrder() runs. Never trust a
    // browser redirect as proof of payment.
    await persistOrder(order);
    return order;
  }

  await walletApply({
    userId: input.user.id, type: "purchase", amountCents: -total,
    reference: order.publicId, note: "Order payment",
  }).catch((e) => {
    order.status = "failed";
    order.history.push({ status: "failed", at: new Date().toISOString(), note: "insufficient_balance" });
    throw e;
  });
  await notify(input.user.id, "payment_confirmed");
  await fulfilOrder(order, lines.map(({ product, quote }) => ({
    providerProductId: product.providerProductId, quantity: quote.quantity,
  })));
  if (coupon) consumeCoupon(coupon.code);
  await persistOrder(order);
  return order;
}

export async function fulfilOrder(
  order: Order,
  lines?: { providerProductId: string; quantity: number }[],
): Promise<Order> {
  const provider = activeProvider();
  order.status = "processing";
  order.history.push({ status: "processing", at: new Date().toISOString() });
  const items = lines ?? order.items.map((i) => ({
    providerProductId: i.productId.replace(/^goodkey-|^demo-/, ""), quantity: i.quantity,
  }));
  try {
    const deliveries = [];
    for (const [index, line] of items.entries()) {
      const result = await provider.createOrder({
        providerProductId: line.providerProductId, quantity: line.quantity,
        requestId: `${order.requestId}-${index}`,
      });
      if (result.status === "failed") throw new Error("provider_failed");
      order.providerOrderId = result.providerOrderId;
      deliveries.push(...result.delivery);
    }
    // Encrypt at rest; decrypt only for the owner on read.
    order.delivery = deliveries.map((d) => ({ ...d, value: encryptDelivery(d.value) }));
    order.status = "delivered";
    order.deliveredAt = new Date().toISOString();
    order.history.push({ status: "delivered", at: order.deliveredAt });
    await notify(order.userId, "delivered");
  } catch {
    order.status = "failed";
    order.history.push({ status: "failed", at: new Date().toISOString() });
    await walletApply({
      userId: order.userId, type: "refund", amountCents: order.totalCents,
      reference: order.publicId, note: "Automatic refund: provider failure",
    }).catch(() => undefined);
    order.status = "refunded";
    order.history.push({ status: "refunded", at: new Date().toISOString() });
    await notify(order.userId, "failed");
  }
  await persistOrder(order);
  return order;
}

/** Owner-only read with delivery decrypted. Admins see metadata, not secrets, unless owner. */
export function presentOrder(order: Order, viewer: SessionUser): Order {
  const isOwner = order.userId === viewer.id;
  return {
    ...order,
    delivery: isOwner
      ? order.delivery.map((d) => ({ ...d, value: safeDecrypt(d.value) }))
      : order.delivery.map((d) => ({ ...d, value: "••••••••" })),
  };
}
function safeDecrypt(value: string): string {
  try { return decryptDelivery(value); } catch { return value; }
}

export function listOrders(user: SessionUser): Order[] {
  const rows = user.role === "admin" ? store.orders : store.orders.filter((o) => o.userId === user.id);
  return rows.map((o) => presentOrder(o, user));
}
export function getOrder(id: string, user: SessionUser): Order | null {
  const order = store.orders.find((o) => o.id === id || o.publicId === id);
  if (!order) return null;
  if (order.userId !== user.id && user.role !== "admin") return null;
  return presentOrder(order, user);
}
export function rawOrder(id: string): Order | null {
  return store.orders.find((o) => o.id === id || o.publicId === id) ?? null;
}

/** Mirror to Supabase when configured (orders + items + encrypted deliveries). */
async function persistOrder(order: Order) {
  if (!hasSupabase || order.userId.startsWith("demo-")) return;
  const admin = supabaseAdmin();
  if (!admin) return;
  await admin.from("orders").upsert({
    id: order.id, public_id: order.publicId, user_id: order.userId,
    status: order.status, total_cents: order.totalCents,
    discount_cents: order.discountCents, currency: order.currency,
    coupon_code: order.couponCode ?? null, provider_order_id: order.providerOrderId ?? null,
    request_id: order.requestId, delivered_at: order.deliveredAt ?? null,
  });
  await admin.from("order_items").delete().eq("order_id", order.id);
  await admin.from("order_items").insert(order.items.map((i) => ({
    order_id: order.id, product_id: i.productId, name_ar: i.nameAr, name_en: i.nameEn,
    quantity: i.quantity, unit_price_cents: i.unitPriceCents,
  })));
  if (order.delivery.length > 0) {
    await admin.from("deliveries").delete().eq("order_id", order.id);
    await admin.from("deliveries").insert(order.delivery.map((d) => ({
      order_id: order.id, type: d.type, label: d.label, encrypted_value: d.value,
    })));
  }
}
