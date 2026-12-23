
import { hasSupabase } from "../env";
import { demoBalance, store } from "../store";
import { supabaseAdmin } from "../supabase/server";
import type { TxType, WalletTx } from "../types";

/**
 * Wallet = append-only ledger, never a bare editable balance field.
 * Production: atomic Postgres function wallet_apply() (row lock +
 * balance check + ledger insert in one transaction).
 * Demo: in-memory ledger with the same rules.
 */
export async function walletBalance(userId: string): Promise<number> {
  if (hasSupabase) {
    const admin = supabaseAdmin();
    if (admin) {
      const { data } = await admin.from("wallets").select("balance_cents").eq("user_id", userId).single();
      return data?.balance_cents ?? 0;
    }
  }
  return demoBalance(userId);
}

export async function walletApply(input: {
  userId: string; type: TxType; amountCents: number; reference: string; note?: string;
}): Promise<{ balanceAfterCents: number }> {
  if (hasSupabase) {
    const admin = supabaseAdmin();
    if (admin) {
      const { data, error } = await admin.rpc("wallet_apply", {
        p_user_id: input.userId, p_type: input.type,
        p_amount_cents: input.amountCents, p_reference: input.reference, p_note: input.note ?? null,
      });
      if (error) throw new Error(error.message.includes("insufficient") ? "insufficient_balance" : "wallet_failed");
      return { balanceAfterCents: Number(data) };
    }
  }
  const balance = demoBalance(input.userId);
  const next = balance + input.amountCents;
  if (next < 0) throw new Error("insufficient_balance");
  store.balances.set(input.userId, next);
  const tx: WalletTx = {
    id: crypto.randomUUID(), userId: input.userId, type: input.type,
    amountCents: input.amountCents, balanceAfterCents: next,
    reference: input.reference, note: input.note, createdAt: new Date().toISOString(),
  };
  store.walletTx.unshift(tx);
  return { balanceAfterCents: next };
}

export async function walletTransactions(userId: string): Promise<WalletTx[]> {
  if (hasSupabase) {
    const admin = supabaseAdmin();
    if (admin) {
      const { data } = await admin.from("wallet_transactions").select("*")
        .eq("user_id", userId).order("created_at", { ascending: false }).limit(100);
      return (data ?? []).map((r) => ({
        id: r.id, userId: r.user_id, type: r.type, amountCents: r.amount_cents,
        balanceAfterCents: r.balance_after_cents, reference: r.reference,
        note: r.note ?? undefined, createdAt: r.created_at,
      }));
    }
  }
  return store.walletTx.filter((t) => t.userId === userId);
}
