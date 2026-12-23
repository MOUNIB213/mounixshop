
import { z } from "zod";
export const quoteSchema = z.object({
  productId: z.string().min(1).max(200),
  quantity: z.number().int().min(1).max(1000),
});
export const createOrderSchema = z.object({
  items: z.array(z.object({
    productId: z.string().min(1).max(200),
    quantity: z.number().int().min(1).max(1000),
  })).min(1).max(20),
  couponCode: z.string().trim().max(64).optional(),
  paymentMethod: z.enum(["wallet", "manual", "gateway"]),
  requestId: z.string().uuid(),
});
export const manualPaymentSchema = z.object({
  method: z.string().min(1).max(80),
  amountCents: z.number().int().positive().max(10_000_000),
  proofName: z.string().max(200).optional(),
});
export const couponSchema = z.object({
  code: z.string().trim().min(3).max(64).regex(/^[A-Za-z0-9_-]+$/),
  kind: z.enum(["percent", "fixed"]),
  value: z.number().positive().max(100000),
  minOrderCents: z.number().int().min(0).default(0),
  maxDiscountCents: z.number().int().positive().optional(),
  usageLimit: z.number().int().positive().optional(),
  endsAt: z.string().datetime().optional(),
  source: z.enum(["internal", "provider"]).default("internal"),
});
export const authSchema = z.object({
  email: z.string().email().max(200),
  password: z.string().min(8).max(200),
  name: z.string().trim().min(1).max(100).optional(),
});
