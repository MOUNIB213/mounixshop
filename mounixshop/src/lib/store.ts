
import type { AppNotification, Coupon, Order, PaymentRecord, WalletTx } from "./types";
import { demoCoupons } from "./demo-data";

/**
 * In-memory demo store (globalThis so dev HMR keeps state).
 * Production persists everything in Supabase Postgres (see migrations);
 * services branch on hasSupabase. Demo data resets on server restart.
 */
interface DemoStore {
  orders: Order[]; walletTx: WalletTx[]; balances: Map<string, number>;
  payments: PaymentRecord[]; notifications: AppNotification[]; coupons: Coupon[];
  adminLogs: { id: string; admin: string; action: string; detail: string; at: string }[];
  productOverrides: Map<string, { visible?: boolean; priceCents?: number }>;
  processedWebhooks: Set<string>;
}
const g = globalThis as unknown as { __mounixStore?: DemoStore };
export const store: DemoStore = g.__mounixStore ??= {
  orders: [], walletTx: [], balances: new Map(), payments: [],
  notifications: [], coupons: [...demoCoupons], adminLogs: [],
  productOverrides: new Map(), processedWebhooks: new Set(),
};
export function demoBalance(userId: string): number {
  if (!store.balances.has(userId)) store.balances.set(userId, 10000); // $100 demo credit
  return store.balances.get(userId)!;
}
export function logAdmin(admin: string, action: string, detail: string) {
  store.adminLogs.unshift({ id: crypto.randomUUID(), admin, action, detail, at: new Date().toISOString() });
}
