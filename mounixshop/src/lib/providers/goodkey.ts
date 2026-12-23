
import { applyMargin, env, hasGoodKey } from "../env";
import type { ProviderAdapter, ProviderOrderResult } from "./types";
import type { Category, Coupon, DeliveryItem, Product, Quote } from "../types";

/**
 * GoodKey API v1 adapter. Server-only: the API key never reaches the
 * browser. Endpoint shapes follow the project spec:
 *   GET  /categories, GET /products, GET /products/:id
 *   GET  /quote?product_id=&quantity=
 *   POST /orders  (request_id = idempotency key), GET /orders/:id
 *   GET  /coupons, POST /coupons
 * Field mapping is defensive: unknown/renamed fields degrade safely.
 * Verify against the live GoodKey docs when the key arrives.
 */
export class GoodKeyProvider implements ProviderAdapter {
  readonly id = "goodkey";
  readonly name = "GoodKey";
  isConfigured() { return hasGoodKey; }

  private async request<T>(path: string, init?: RequestInit): Promise<T> {
    if (!hasGoodKey) throw new Error("goodkey_not_configured");
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 15000);
    try {
      const res = await fetch(`${env.goodkeyBaseUrl}${path}`, {
        ...init,
        signal: controller.signal,
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${env.goodkeyApiKey}`,
          "X-API-Key": env.goodkeyApiKey,
          ...(init?.headers ?? {}),
        },
        cache: "no-store",
      });
      if (!res.ok) throw new Error(`goodkey_http_${res.status}`);
      return (await res.json()) as T;
    } finally { clearTimeout(timeout); }
  }

  private mapProduct(raw: Record<string, unknown>): Product {
    const providerPrice = Math.round(Number(raw.price ?? raw.cost ?? 0) * 100);
    const stock = raw.stock != null ? Number(raw.stock) : raw.quantity != null ? Number(raw.quantity) : undefined;
    const type = String(raw.type ?? "code");
    return {
      id: `goodkey-${String(raw.id)}`, providerId: this.id,
      providerProductId: String(raw.id), slug: String(raw.slug ?? raw.id),
      nameAr: String(raw.name_ar ?? raw.name ?? ""), nameEn: String(raw.name_en ?? raw.name ?? ""),
      descriptionAr: String(raw.description_ar ?? raw.description ?? ""),
      descriptionEn: String(raw.description_en ?? raw.description ?? ""),
      image: String(raw.image ?? raw.image_url ?? "/images/hero.webp"),
      categorySlug: String(raw.category_slug ?? raw.category_id ?? "general"),
      type: (["code", "account", "gift_card", "url"].includes(type) ? type : "code") as Product["type"],
      providerPriceCents: providerPrice, priceCents: applyMargin(providerPrice),
      currency: String(raw.currency ?? env.currency),
      minQty: Number(raw.min_quantity ?? 1), maxQty: Number(raw.max_quantity ?? 100),
      packSize: raw.pack_size != null ? Number(raw.pack_size) : undefined,
      available: raw.available !== false && (stock === undefined || stock > 0),
      stock, bonusQty: Number(raw.bonus_quantity ?? 0),
      deliveryMethod: (["code", "account", "url", "custom"].includes(String(raw.delivery_type))
        ? String(raw.delivery_type) : "code") as Product["deliveryMethod"],
      featured: Boolean(raw.featured), visible: true,
      updatedAt: String(raw.updated_at ?? new Date().toISOString()),
    };
  }

  async listCategories(): Promise<Category[]> {
    const data = await this.request<{ data?: Record<string, unknown>[] } | Record<string, unknown>[]>("/categories");
    const rows = Array.isArray(data) ? data : data.data ?? [];
    return rows.map((r, i) => ({
      id: String(r.id), slug: String(r.slug ?? r.id),
      nameAr: String(r.name_ar ?? r.name ?? ""), nameEn: String(r.name_en ?? r.name ?? ""),
      image: String(r.image ?? "/images/hero.webp"), sort: Number(r.sort ?? i),
    }));
  }
  async listProducts(): Promise<Product[]> {
    const data = await this.request<{ data?: Record<string, unknown>[] } | Record<string, unknown>[]>("/products");
    const rows = Array.isArray(data) ? data : data.data ?? [];
    return rows.map((r) => this.mapProduct(r));
  }
  async getProduct(id: string): Promise<Product | null> {
    try {
      const data = await this.request<Record<string, unknown>>(`/products/${encodeURIComponent(id)}`);
      const row = (data.data as Record<string, unknown>) ?? data;
      return this.mapProduct(row);
    } catch { return null; }
  }
  async quote(id: string, quantity: number): Promise<Quote> {
    const data = await this.request<Record<string, unknown>>(
      `/quote?product_id=${encodeURIComponent(id)}&quantity=${quantity}`);
    const q = (data.data as Record<string, unknown>) ?? data;
    const unitProvider = Math.round(Number(q.unit_price ?? q.price ?? 0) * 100);
    const unit = applyMargin(unitProvider);
    const totalProvider = Math.round(Number(q.total ?? 0) * 100);
    const total = totalProvider ? applyMargin(totalProvider) : unit * quantity;
    return {
      productId: `goodkey-${id}`, quantity,
      bonusQuantity: Number(q.bonus_quantity ?? q.free_quantity ?? 0),
      unitPriceCents: unit, subtotalCents: unit * quantity,
      discountCents: Math.max(0, unit * quantity - total),
      totalCents: total, currency: String(q.currency ?? env.currency),
      available: q.available !== false, quotedAt: new Date().toISOString(),
    };
  }
  private mapDelivery(raw: unknown): DeliveryItem[] {
    if (!Array.isArray(raw)) return [];
    return raw.map((d) => {
      const item = d as Record<string, unknown>;
      const type = String(item.type ?? "code");
      const value = type === "account"
        ? `${String(item.email ?? item.username ?? "")} / ${String(item.password ?? "")}`
        : String(item.code ?? item.key ?? item.url ?? item.value ?? item.data ?? "");
      return {
        type: (["code", "account", "url", "custom"].includes(type) ? type : "custom") as DeliveryItem["type"],
        label: String(item.label ?? type), value,
      };
    }).filter((d) => d.value.trim().length > 0);
  }
  async createOrder(input: { providerProductId: string; quantity: number; requestId: string }): Promise<ProviderOrderResult> {
    const data = await this.request<Record<string, unknown>>("/orders", {
      method: "POST",
      body: JSON.stringify({
        product_id: input.providerProductId, quantity: input.quantity,
        request_id: input.requestId,
      }),
      headers: { "Idempotency-Key": input.requestId },
    });
    const o = (data.data as Record<string, unknown>) ?? data;
    const status = String(o.status ?? "processing").toLowerCase();
    return {
      providerOrderId: String(o.order_public_id ?? o.id ?? ""),
      status: status === "delivered" || status === "completed" ? "delivered"
        : status === "failed" ? "failed" : "processing",
      delivery: this.mapDelivery(o.delivery ?? o.items ?? o.codes),
    };
  }
  async getOrder(providerOrderId: string): Promise<ProviderOrderResult> {
    const data = await this.request<Record<string, unknown>>(`/orders/${encodeURIComponent(providerOrderId)}`);
    const o = (data.data as Record<string, unknown>) ?? data;
    const status = String(o.status ?? "processing").toLowerCase();
    return {
      providerOrderId,
      status: status === "delivered" || status === "completed" ? "delivered"
        : status === "failed" ? "failed" : "processing",
      delivery: this.mapDelivery(o.delivery ?? o.items ?? o.codes),
    };
  }
  async listCoupons(): Promise<Coupon[]> {
    const data = await this.request<{ data?: Record<string, unknown>[] } | Record<string, unknown>[]>("/coupons");
    const rows = Array.isArray(data) ? data : data.data ?? [];
    return rows.map((r) => ({
      code: String(r.code), kind: r.type === "fixed" ? "fixed" : "percent",
      value: Number(r.value ?? 0), minOrderCents: Math.round(Number(r.min_order ?? 0) * 100),
      maxDiscountCents: r.max_discount != null ? Math.round(Number(r.max_discount) * 100) : undefined,
      startsAt: String(r.starts_at ?? new Date().toISOString()),
      endsAt: String(r.ends_at ?? new Date(Date.now() + 30 * 86400000).toISOString()),
      usageLimit: r.usage_limit != null ? Number(r.usage_limit) : undefined,
      usedCount: Number(r.used_count ?? 0), active: r.active !== false, source: "provider" as const,
    }));
  }
  async createCoupon(input: Partial<Coupon> & { code: string }): Promise<Coupon> {
    await this.request("/coupons", {
      method: "POST",
      body: JSON.stringify({
        code: input.code, type: input.kind ?? "percent", value: input.value ?? 10,
        min_order: (input.minOrderCents ?? 0) / 100,
        max_discount: input.maxDiscountCents ? input.maxDiscountCents / 100 : undefined,
        ends_at: input.endsAt, usage_limit: input.usageLimit,
      }),
    });
    const all = await this.listCoupons();
    const found = all.find((c) => c.code === input.code.toUpperCase());
    if (!found) throw new Error("coupon_create_unverified");
    return found;
  }
}
