
import { errorStatus, fail, ok } from "@/lib/api";
import { requireUser } from "@/lib/auth";
import { walletBalance, walletTransactions } from "@/lib/services/wallet";

export async function GET() {
  try {
    const user = await requireUser();
    const [balanceCents, transactions] = await Promise.all([
      walletBalance(user.id), walletTransactions(user.id),
    ]);
    return ok({ balanceCents, transactions });
  } catch (e) {
    const message = e instanceof Error ? e.message : "failed";
    return fail(message, errorStatus(message));
  }
}
