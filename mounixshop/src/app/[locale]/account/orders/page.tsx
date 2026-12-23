
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { AccountNav, statusClass, statusLabel } from "@/components/account-shell";
import { currentUser } from "@/lib/auth";
import { isLocale, t } from "@/lib/i18n";
import { formatMoney } from "@/lib/money";
import { listOrders } from "@/lib/services/orders";

export default async function OrdersPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const user = await currentUser();
  if (!user) redirect(`/${locale}/auth/login`);
  const dict = t(locale);
  const orders = listOrders(user).filter((o) => o.userId === user.id);
  return (
    <div className="mx-auto max-w-6xl space-y-8 px-4 py-12">
      <h1 className="text-4xl font-black text-navy-900">{dict.orders}</h1>
      <AccountNav locale={locale} active="orders" />
      {orders.length === 0 ? (
        <div className="text-center">
          <p className="text-lg font-bold text-slate-500">{locale === "ar" ? "لا طلبات بعد." : "No orders yet."}</p>
          <Link href={`/${locale}/products`} className="btn-primary mt-6">{dict.continueShopping}</Link>
        </div>
      ) : (
        <ul className="space-y-4">
          {orders.map((o) => (
            <li key={o.id}>
              <Link href={`/${locale}/account/orders/${o.publicId}`} className="card flex flex-wrap items-center gap-4 p-5">
                <span className="font-black" dir="ltr">{o.publicId}</span>
                <span className="flex-1 text-sm text-slate-500">{o.items.map((i) => `${locale === "ar" ? i.nameAr : i.nameEn} × ${i.quantity}`).join("، ")}</span>
                <span className={`chip ${statusClass(o.status)}`}>{statusLabel(o.status, locale)}</span>
                <span className="font-black">{formatMoney(o.totalCents, o.currency, locale)}</span>
                <span className="text-sm text-slate-400">{new Date(o.createdAt).toLocaleDateString(locale === "ar" ? "ar-DZ" : "en-US")}</span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
