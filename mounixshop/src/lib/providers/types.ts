
import type { Category, Coupon, DeliveryItem, Product, Quote } from "../types";

/**
 * ProviderAdapter — the contract every product supplier implements.
 * Adding a new provider = one new class implementing this interface +
 * one line in registry.ts. The store, orders, wallet and admin never
 * change. GoodKey is the first adapter; DemoProvider powers preview mode.
 */
export interface ProviderOrderResult {
  providerOrderId: string;
  status: "processing" | "delivered" | "failed";
  delivery: DeliveryItem[];
}
export interface ProviderAdapter {
  readonly id: string;
  readonly name: string;
  isConfigured(): boolean;
  listCategories(): Promise<Category[]>;
  listProducts(): Promise<Product[]>;
  getProduct(providerProductId: string): Promise<Product | null>;
  quote(providerProductId: string, quantity: number): Promise<Quote>;
  /** requestId is a stable idempotency key: retries must not double-buy. */
  createOrder(input: { providerProductId: string; quantity: number; requestId: string }): Promise<ProviderOrderResult>;
  getOrder(providerOrderId: string): Promise<ProviderOrderResult>;
  listCoupons(): Promise<Coupon[]>;
  createCoupon(input: Partial<Coupon> & { code: string }): Promise<Coupon>;
}
