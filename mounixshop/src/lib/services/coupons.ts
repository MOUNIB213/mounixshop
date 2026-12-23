
import { store } from "../store";
import type { Coupon } from "../types";

export function findCoupon(code?: string): Coupon | null {
  if (!code) return null;
  const coupon = store.coupons.find((c) => c.code === code.trim().toUpperCase());
  if (!coupon || !coupon.active) return null;
  const now = Date.now();
  if (now < Date.parse(coupon.startsAt) || now > Date.parse(coupon.endsAt)) return null;
  if (coupon.usageLimit != null && coupon.usedCount >= coupon.usageLimit) return null;
  return coupon;
}
export function couponDiscount(coupon: Coupon | null, subtotalCents: number): number {
  if (!coupon || subtotalCents < coupon.minOrderCents) return 0;
  const raw = coupon.kind === "percent" ? Math.floor(subtotalCents * coupon.value / 100) : coupon.value;
  const capped = coupon.maxDiscountCents != null ? Math.min(raw, coupon.maxDiscountCents) : raw;
  return Math.min(capped, subtotalCents);
}
export function consumeCoupon(code?: string) {
  const coupon = findCoupon(code);
  if (coupon) coupon.usedCount += 1;
}
