
import { notFound, redirect } from "next/navigation";
import { AdminClient } from "@/components/admin-client";
import { currentUser } from "@/lib/auth";
import { isLocale } from "@/lib/i18n";
import { allProviders } from "@/lib/providers/registry";
import { getCatalog } from "@/lib/services/catalog";
import { store } from "@/lib/store";

export default async function AdminPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const user = await currentUser();
  if (!user) redirect(`/${locale}/auth/login`);
  if (user.role !== "admin") redirect(`/${locale}/account`);
  const { products } = await getCatalog();
  const orders = store.orders;
  const delivered = orders.filter((o) => o.status === "delivered");
  const data = {
    stats: {
      salesCents: delivered.reduce((s, o) => s + o.totalCents, 0),
      orders: orders.length,
      processing: orders.filter((o) => o.status === "processing" || o.status === "pending").length,
      delivered: delivered.length,
      failed: orders.filter((o) => o.status === "failed" || o.status === "refunded").length,
      customers: new Set(orders.map((o) => o.userId)).size,
      pendingPayments: store.payments.filter((p) => p.status === "pending").length,
    },
    products,
    orders: orders.map((o) => ({ ...o, delivery: o.delivery.map((d) => ({ ...d, value: "••••••••" })) })),
    payments: store.payments, coupons: store.coupons,
    logs: store.adminLogs.slice(0, 50), providers: allProviders(),
  };
  return (
    <div className="mx-auto max-w-7xl px-4 py-12">
      <AdminClient locale={locale} data={data} />
    </div>
  );
}
