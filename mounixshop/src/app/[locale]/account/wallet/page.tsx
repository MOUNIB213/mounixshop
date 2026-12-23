
import { notFound, redirect } from "next/navigation";
import { AccountNav } from "@/components/account-shell";
import { WalletClient } from "@/components/wallet-client";
import { currentUser } from "@/lib/auth";
import { isLocale, t } from "@/lib/i18n";
import { store } from "@/lib/store";
import { walletBalance, walletTransactions } from "@/lib/services/wallet";

export default async function WalletPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const user = await currentUser();
  if (!user) redirect(`/${locale}/auth/login`);
  const [balanceCents, transactions] = await Promise.all([walletBalance(user.id), walletTransactions(user.id)]);
  return (
    <div className="mx-auto max-w-6xl space-y-8 px-4 py-12">
      <h1 className="text-4xl font-black text-navy-900">{t(locale).wallet}</h1>
      <AccountNav locale={locale} active="wallet" />
      <WalletClient locale={locale} balanceCents={balanceCents} transactions={transactions}
        payments={store.payments.filter((p) => p.userId === user.id)} />
    </div>
  );
}
