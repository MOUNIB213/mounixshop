
import Link from "next/link";
import { Bell, Package, User, Wallet } from "lucide-react";
import { t } from "@/lib/i18n";
import type { Locale } from "@/lib/types";

export function AccountNav({ locale, active }: { locale: Locale; active: string }) {
  const dict = t(locale);
  const items = [
    { href: `/${locale}/account`, label: dict.account, icon: User, key: "profile" },
    { href: `/${locale}/account/orders`, label: dict.orders, icon: Package, key: "orders" },
    { href: `/${locale}/account/wallet`, label: dict.wallet, icon: Wallet, key: "wallet" },
    { href: `/${locale}/account`, label: dict.notifications, icon: Bell, key: "notifications" },
  ];
  return (
    <nav className="flex flex-wrap gap-2">
      {items.map(({ href, label, icon: Icon, key }) => (
        <Link key={key} href={href}
          className={`flex items-center gap-2 rounded-2xl px-4 py-2.5 font-bold ${active === key ? "bg-electric-500 text-white" : "bg-mist-100 text-navy-900 hover:bg-mist-200"}`}>
          <Icon size={17} /> {label}
        </Link>
      ))}
    </nav>
  );
}
export function statusLabel(status: string, locale: Locale): string {
  const dict = t(locale);
  return ({ pending: dict.pending, processing: dict.processing, delivered: dict.delivered, failed: dict.failed, refunded: dict.refunded } as Record<string, string>)[status] ?? status;
}
export function statusClass(status: string): string {
  return ({ delivered: "bg-emerald-100 text-emerald-700", failed: "bg-red-100 text-red-700", refunded: "bg-amber-100 text-amber-700", processing: "bg-blue-100 text-blue-700", pending: "bg-slate-100 text-slate-700" } as Record<string, string>)[status] ?? "bg-slate-100 text-slate-700";
}
