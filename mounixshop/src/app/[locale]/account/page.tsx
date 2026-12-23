
import { notFound, redirect } from "next/navigation";
import { AccountNav, statusClass, statusLabel } from "@/components/account-shell";
import { currentUser } from "@/lib/auth";
import { isLocale, t } from "@/lib/i18n";
import { formatMoney } from "@/lib/money";
import { listNotifications } from "@/lib/services/notifications";
import { listOrders } from "@/lib/services/orders";
import { walletBalance } from "@/lib/services/wallet";

export default async function AccountPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const user = await currentUser();
  if (!user) redirect(`/${locale}/auth/login`);
  const dict = t(locale);
  const [balance, orders, notifications] = await Promise.all([
    walletBalance(user.id), Promise.resolve(listOrders(user)), listNotifications(user.id),
  ]);
  return (
    <div className="mx-auto max-w-6xl space-y-8 px-4 py-12">
      <div>
        <h1 className="text-4xl font-black text-navy-900">{dict.account}</h1>
        <p className="mt-2 font-bold text-slate-500">{user.name} · <span dir="ltr">{user.email}</span>{user.role === "admin" ? " · Admin" : ""}</p>
      </div>
      <AccountNav locale={locale} active="profile" />
      <div className="grid gap-5 sm:grid-cols-3">
        <div className="card p-6"><p className="font-bold text-slate-500">{dict.balance}</p>
          <p className="mt-2 text-3xl font-black text-electric-600">{formatMoney(balance, "USD", locale)}</p></div>
        <div className="card p-6"><p className="font-bold text-slate-500">{dict.orders}</p>
          <p className="mt-2 text-3xl font-black text-navy-900">{orders.length}</p></div>
        <div className="card p-6"><p className="font-bold text-slate-500">{dict.notifications}</p>
          <p className="mt-2 text-3xl font-black text-navy-900">{notifications.filter((n) => !n.read).length}</p></div>
      </div>
      <section className="card p-6">
        <h2 className="text-2xl font-black">{dict.notifications}</h2>
        {notifications.length === 0
          ? <p className="mt-4 text-slate-500">{locale === "ar" ? "لا إشعارات بعد." : "No notifications yet."}</p>
          : <ul className="mt-4 space-y-3">{notifications.map((n) => (
              <li key={n.id} className={`rounded-2xl p-4 ${n.read ? "bg-mist-100/60" : "bg-blue-50"}`}>
                <p className="font-extrabold">{locale === "ar" ? n.titleAr : n.titleEn}</p>
                <p className="text-sm text-slate-600">{locale === "ar" ? n.bodyAr : n.bodyEn}</p>
                <p className="mt-1 text-xs text-slate-400">{new Date(n.createdAt).toLocaleString(locale === "ar" ? "ar-DZ" : "en-US")}</p>
              </li>))}</ul>}
      </section>
      {orders.length > 0 && (
        <section className="card p-6">
          <h2 className="text-2xl font-black">{dict.orders}</h2>
          <ul className="mt-4 divide-y divide-mist-200">
            {orders.slice(0, 5).map((o) => (
              <li key={o.id} className="flex flex-wrap items-center justify-between gap-3 py-3">
                <span className="font-bold" dir="ltr">{o.publicId}</span>
                <span className={`chip ${statusClass(o.status)}`}>{statusLabel(o.status, locale)}</span>
                <span className="font-black">{formatMoney(o.totalCents, o.currency, locale)}</span>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
