
export type Locale = "ar" | "en";
export type ProductType = "code" | "account" | "gift_card" | "url";
export type OrderStatus = "pending" | "processing" | "delivered" | "failed" | "refunded";
export type DeliveryType = "code" | "account" | "url" | "custom";
export type TxType = "deposit" | "purchase" | "refund" | "adjustment";

export interface Category { id: string; slug: string; nameAr: string; nameEn: string; image: string; sort: number; }
export interface Product {
  id: string; providerId: string; providerProductId: string; slug: string;
  nameAr: string; nameEn: string; descriptionAr: string; descriptionEn: string;
  image: string; categorySlug: string; type: ProductType;
  providerPriceCents: number; priceCents: number; compareAtCents?: number;
  currency: string; minQty: number; maxQty: number; packSize?: number;
  available: boolean; stock?: number; bonusQty: number; deliveryMethod: DeliveryType;
  featured: boolean; visible: boolean; updatedAt: string;
}
export interface Quote {
  productId: string; quantity: number; bonusQuantity: number;
  unitPriceCents: number; subtotalCents: number; discountCents: number;
  totalCents: number; currency: string; available: boolean; quotedAt: string;
}
export interface DeliveryItem { type: DeliveryType; label: string; value: string; }
export interface OrderItem { productId: string; nameAr: string; nameEn: string; quantity: number; unitPriceCents: number; }
export interface Order {
  id: string; publicId: string; userId: string; userEmail: string;
  status: OrderStatus; items: OrderItem[]; totalCents: number; discountCents: number;
  currency: string; couponCode?: string; providerOrderId?: string; requestId: string;
  delivery: DeliveryItem[]; createdAt: string; deliveredAt?: string; history: { status: OrderStatus; at: string; note?: string }[];
}
export interface WalletTx { id: string; userId: string; type: TxType; amountCents: number; balanceAfterCents: number; reference: string; note?: string; createdAt: string; }
export interface Coupon { code: string; kind: "percent" | "fixed"; value: number; minOrderCents: number; maxDiscountCents?: number; productId?: string; startsAt: string; endsAt: string; usageLimit?: number; usedCount: number; active: boolean; source: "internal" | "provider"; }
export interface AppNotification { id: string; userId: string; titleAr: string; titleEn: string; bodyAr: string; bodyEn: string; read: boolean; createdAt: string; }
export interface PaymentRecord { id: string; userId: string; userEmail: string; method: string; amountCents: number; currency: string; proofName?: string; status: "pending" | "approved" | "rejected" | "paid" | "failed" | "cancelled"; createdAt: string; }
export interface SessionUser { id: string; email: string; name: string; role: "customer" | "admin"; demo: boolean; }
