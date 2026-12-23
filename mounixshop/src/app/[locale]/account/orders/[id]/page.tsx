
import { notFound, redirect } from "next/navigation";
import { AccountNav, statusClass, statusLabel } from "@/components/account-shell";
import { DeliveryList } from "@/components/delivery-list";
import { currentUser } from "@/lib/auth";
import { isLocale, t } from "@/lib/i18n";
import { formatMoney } from "@/lib/money";
import { getOrder } from "@/lib/services/orders";

export default async function OrderPage({ params }: { params: Promise<{ locale: string; id: string }> }) {
  const { locale, id } = await params;
  if (!isLocale(locale)) notFound();
  const user = await currentUser();
  if (!user) redirect(`/${locale}/auth/login`);
  const order = getOrder(id, user);
  if (!order) notFound();
  const dict = t(locale);
  return (
    <div className="mx-auto max-w-4xl space-y-8 px-4 py-12">
      <div className="flex flex-wrap items-center gap-4">
        <h1 className="text-3xl font-black text-navy-900" dir="ltr">{order.publicId}</h1>
        <span className={`chip ${statusClass(order.status)}`}>{statusLabel(order.status, locale)}</span>
      </div>
      <AccountNav locale={locale} active="orders" />
      <section className="card space-y-3 p-6">
        {order.items.map((i, idx) => (
          <div key={idx} className="flex justify-between gap-3">
            <span className="font-bold">{locale === "ar" ? i.nameAr : i.nameEn} × {i.quantity}</span>
            <span className="font-black">{formatMoney(i.unitPriceCents * i.quantity, order.currency, locale)}</span>
          </div>
        ))}
        {order.discountCents > 0 && (
          <div className="flex justify-between font-bold text-emerald-600">
            <span>{dict.coupon} {order.couponCode}</span><span>−{formatMoney(order.discountCents, order.currency, locale)}</span>
          </div>
        )}
        <div className="border-t border-mist-200 pt-3 text-2xl font-black">
          {dict.total}: {formatMoney(order.totalCents, order.currency, locale)}
        </div>
        <p className="text-sm text-slate-500">{dict.date}: {new Date(order.createdAt).toLocaleString(locale === "ar" ? "ar-DZ" : "en-US")}</p>
      </section>
      <section className="card space-y-4 p-6">
        <h2 className="text-2xl font-black">{dict.delivery}</h2>
        {order.delivery.length > 0
          ? <DeliveryList items={order.delivery} locale={locale} />
          : <p className="font-bold text-slate-500">{statusLabel(order.status, locale)}…</p>}
      </section>
      <section className="card space-y-3 p-6">
        <h2 className="text-xl font-black">{locale === "ar" ? "سجل الحالة" : "Status history"}</h2>
        <ol className="space-y-2">
          {order.history.map((h, i) => (
            <li key={i} className="flex flex-wrap gap-3 text-sm">
              <span className={`chip ${statusClass(h.status)}`}>{statusLabel(h.status, locale)}</span>
              <span className="text-slate-500">{new Date(h.at).toLocaleString(locale === "ar" ? "ar-DZ" : "en-US")}</span>
              {h.note && <span className="text-slate-400">{h.note}</span>}
            </li>
          ))}
        </ol>
      </section>
    </div>
  );
}
