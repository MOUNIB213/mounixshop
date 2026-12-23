
import { demoCategories, demoCoupons, demoProducts } from "../demo-data";
import type { ProviderAdapter, ProviderOrderResult } from "./types";
import type { Coupon, Product, Quote } from "../types";
import { randomUUID } from "crypto";

/** Local sample provider so the store works fully before keys exist. */
export class DemoProvider implements ProviderAdapter {
  readonly id = "demo";
  readonly name = "Demo (local sample data)";
  isConfigured() { return true; }
  async listCategories() { return demoCategories; }
  async listProducts() { return demoProducts; }
  async getProduct(id: string) { return demoProducts.find((p) => p.providerProductId === id || p.id === id) ?? null; }
  async quote(id: string, quantity: number): Promise<Quote> {
    const p = await this.getProduct(id);
    if (!p) throw new Error("product_not_found");
    const qty = Math.min(Math.max(quantity, p.minQty), p.maxQty);
    return {
      productId: p.id, quantity: qty, bonusQuantity: p.bonusQty * qty,
      unitPriceCents: p.priceCents, subtotalCents: p.priceCents * qty,
      discountCents: 0, totalCents: p.priceCents * qty, currency: p.currency,
      available: p.available, quotedAt: new Date().toISOString(),
    };
  }
  async createOrder(input: { providerProductId: string; quantity: number; requestId: string }): Promise<ProviderOrderResult> {
    const p = await this.getProduct(input.providerProductId);
    if (!p || !p.available) return { providerOrderId: `demo-${input.requestId}`, status: "failed", delivery: [] };
    const delivery = Array.from({ length: input.quantity + p.bonusQty * input.quantity }, (_, i) => ({
      type: p.deliveryMethod,
      label: `${p.nameEn} #${i + 1}`,
      value: p.deliveryMethod === "url"
        ? `https://redeem.mounixshop.example/${randomUUID()}`
        : p.deliveryMethod === "account"
          ? `demo.user.${randomUUID().slice(0, 8)}@example.com / Demo-${randomUUID().slice(0, 10)}`
          : `DEMO-${randomUUID().slice(0, 8).toUpperCase()}-${randomUUID().slice(0, 8).toUpperCase()}`,
    }));
    return { providerOrderId: `demo-${input.requestId}`, status: "delivered", delivery };
  }
  async getOrder(providerOrderId: string): Promise<ProviderOrderResult> {
    return { providerOrderId, status: "delivered", delivery: [] };
  }
  async listCoupons(): Promise<Coupon[]> { return demoCoupons; }
  async createCoupon(input: Partial<Coupon> & { code: string }): Promise<Coupon> {
    const coupon: Coupon = {
      code: input.code.toUpperCase(), kind: input.kind ?? "percent", value: input.value ?? 10,
      minOrderCents: input.minOrderCents ?? 0, maxDiscountCents: input.maxDiscountCents,
      productId: input.productId, startsAt: input.startsAt ?? new Date().toISOString(),
      endsAt: input.endsAt ?? new Date(Date.now() + 30 * 86400000).toISOString(),
      usageLimit: input.usageLimit, usedCount: 0, active: true, source: "internal",
    };
    demoCoupons.push(coupon);
    return coupon;
  }
}
export type { Product };
