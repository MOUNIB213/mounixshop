
"use client";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { BadgePercent, Check, Package, RefreshCw, Settings, ShoppingBag, Users, Wallet, X } from "lucide-react";
import { statusClass, statusLabel } from "./account-shell";
import { formatMoney } from "@/lib/money";
import type { Coupon, Locale, Order, PaymentRecord, Product } from "@/lib/types";

interface AdminData {
  stats: { salesCents: number; orders: number; processing: number; delivered: number; failed: number; customers: number; pendingPayments: number };
  products: Product[]; orders: Order[]; payments: PaymentRecord[]; coupons: Coupon[];
  logs: { id: string; admin: string; action: string; detail: string; at: string }[];
  providers: { id: string; name: string; configured: boolean }[];
}
const tabs = [
  { key: "overview", icon: ShoppingBag, ar: "نظرة عامة", en: "Overview" },
  { key: "products", icon: Package, ar: "المنتجات", en: "Products" },
  { key: "orders", icon: ShoppingBag, ar: "الطلبات", en: "Orders" },
  { key: "payments", icon: Wallet, ar: "المدفوعات", en: "Payments" },
  { key: "coupons", icon: BadgePercent, ar: "القسائم", en: "Coupons" },
  { key: "customers", icon: Users, ar: "العملاء", en: "Customers" },
  { key: "settings", icon: Settings, ar: "الإعدادات", en: "Settings" },
] as const;

export function AdminClient({ locale, data }: { locale: Locale; data: AdminData }) {
  const ar = locale === "ar";
  const router = useRouter();
  const [tab, setTab] = useState<string>("overview");
  const [message, setMessage] = useState("");
  const [couponCode, setCouponCode] = useState("");
  const [couponValue, setCouponValue] = useState("10");
  const [orderQuery, setOrderQuery] = useState("");

  const act = async (payload: Record<string, unknown>) => {
    const res = await fetch("/api/admin", {
      method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(payload),
    });
    const body = await res.json();
    setMessage(body.ok ? (ar ? "تم التنفيذ." : "Done.") : (ar ? "تعذّر التنفيذ." : "Action failed."));
    router.refresh();
  };
  const sync = async () => {
    setMessage(ar ? "جارٍ مزامنة المورد…" : "Syncing provider…");
    const res = await fetch("/api/admin/sync", { method: "POST" });
    const body = await res.json();
    setMessage(body.ok
      ? (ar ? `تمت مزامنة ${body.data.products} منتجًا من ${body.data.provider}.` : `Synced ${body.data.products} products.`)
      : (ar ? "فشلت المزامنة." : "Sync failed."));
    router.refresh();
  };
  const createCoupon = async () => {
    const res = await fetch("/api/coupons", {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ code: couponCode, kind: "percent", value: Number(couponValue), minOrderCents: 0, source: "internal" }),
    });
    const body = await res.json();
    setMessage(body.ok ? (ar ? "أُنشئت القسيمة." : "Coupon created.") : (ar ? "تعذّر إنشاء القسيمة." : "Coupon failed."));
    router.refresh();
  };
  const customers = [...new Map(data.orders.map((o) => [o.userEmail, o])).values()];
  const statCards = [
    [ar ? "المبيعات" : "Sales", formatMoney(data.stats.salesCents, "USD", locale)],
    [ar ? "الطلبات" : "Orders", data.stats.orders],
    [ar ? "قيد التنفيذ" : "Processing", data.stats.processing],
    [ar ? "مكتملة" : "Delivered", data.stats.delivered],
    [ar ? "فاشلة/مستردة" : "Failed/refunded", data.stats.failed],
    [ar ? "العملاء" : "Customers", data.stats.customers],
    [ar ? "مدفوعات بانتظار المراجعة" : "Pending payments", data.stats.pendingPayments],
  ];

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-center gap-3">
        <h1 className="text-4xl font-black text-navy-900">{ar ? "لوحة الإدارة" : "Admin dashboard"}</h1>
        <button type="button" onClick={sync} className="btn-primary ms-auto"><RefreshCw size={17} /> {ar ? "مزامنة المورد" : "Sync provider"}</button>
      </div>
      {message && <p className="rounded-2xl bg-blue-50 p-4 font-bold text-blue-700">{message}</p>}
      <nav className="flex flex-wrap gap-2">
        {tabs.map(({ key, icon: Icon, ar: labelAr, en: labelEn }) => (
          <button key={key} type="button" onClick={() => setTab(key)}
            className={`flex items-center gap-2 rounded-2xl px-4 py-2.5 font-bold ${tab === key ? "bg-navy-900 text-white" : "bg-mist-100 text-navy-900 hover:bg-mist-200"}`}>
            <Icon size={16} /> {ar ? labelAr : labelEn}
          </button>
        ))}
      </nav>

      {tab === "overview" && (
        <>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {statCards.map(([label, value]) => (
              <div key={String(label)} className="card p-5">
                <p className="text-sm font-bold text-slate-500">{label}</p>
                <p className="mt-2 text-3xl font-black text-navy-900">{value}</p>
              </div>
            ))}
          </div>
          <section className="card p-6">
            <h2 className="text-xl font-black">{ar ? "الموردون" : "Providers"}</h2>
            <ul className="mt-3 space-y-2">
              {data.providers.map((p) => (
                <li key={p.id} className="flex items-center gap-3 font-bold">
                  <span className={`size-2.5 rounded-full ${p.configured ? "bg-emerald-500" : "bg-slate-300"}`} />
                  {p.name} <span className="text-sm text-slate-400">{p.configured ? (ar ? "متصل" : "connected") : (ar ? "غير مضبوط" : "not configured")}</span>
                </li>
              ))}
            </ul>
          </section>
          <section className="card p-6">
            <h2 className="text-xl font-black">{ar ? "سجل الإدارة" : "Admin log"}</h2>
            {data.logs.length === 0 ? <p className="mt-3 text-slate-500">—</p> : (
              <ul className="mt-3 space-y-2 text-sm">
                {data.logs.map((l) => (
                  <li key={l.id} className="flex flex-wrap gap-2">
                    <span className="font-bold" dir="ltr">{l.action}</span>
                    <span className="text-slate-500">{l.admin}</span>
                    <span className="text-slate-400">{new Date(l.at).toLocaleString(ar ? "ar-DZ" : "en-US")}</span>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </>
      )}

      {tab === "products" && (
        <div className="card overflow-x-auto p-2">
          <table className="w-full min-w-[720px] text-sm">
            <thead><tr className="text-start text-slate-500">
              <th className="p-3 text-start">{ar ? "المنتج" : "Product"}</th>
              <th className="p-3 text-start">{ar ? "سعر المورد" : "Provider price"}</th>
              <th className="p-3 text-start">{ar ? "سعر البيع" : "Sale price"}</th>
              <th className="p-3 text-start">{ar ? "التوفر" : "Availability"}</th>
              <th className="p-3 text-start">{ar ? "الظهور" : "Visible"}</th>
            </tr></thead>
            <tbody>
              {data.products.map((p) => (
                <tr key={p.id} className="border-t border-mist-200">
                  <td className="p-3 font-bold">{ar ? p.nameAr : p.nameEn}</td>
                  <td className="p-3">{formatMoney(p.providerPriceCents, p.currency, locale)}</td>
                  <td className="p-3 font-black text-electric-600">{formatMoney(p.priceCents, p.currency, locale)}</td>
                  <td className="p-3">{p.available ? "✓" : "✗"} {p.stock != null ? `(${p.stock})` : ""}</td>
                  <td className="p-3">
                    <button type="button" className="btn-ghost !px-3 !py-1.5 text-xs"
                      onClick={() => act({ action: "product.visibility", productId: p.id, visible: !p.visible })}>
                      {p.visible ? (ar ? "إخفاء" : "Hide") : (ar ? "إظهار" : "Show")}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {tab === "orders" && (
        <div className="space-y-4">
          <input value={orderQuery} onChange={(e) => setOrderQuery(e.target.value)}
            placeholder={ar ? "ابحث برقم الطلب أو البريد…" : "Search by order id or email…"} className="input max-w-md" />
          {data.orders.filter((o) => !orderQuery || o.publicId.includes(orderQuery.toUpperCase()) || o.userEmail.includes(orderQuery)).map((o) => (
            <div key={o.id} className="card flex flex-wrap items-center gap-3 p-5">
              <span className="font-black" dir="ltr">{o.publicId}</span>
              <span className="text-sm text-slate-500" dir="ltr">{o.userEmail}</span>
              <span className={`chip ${statusClass(o.status)}`}>{statusLabel(o.status, locale)}</span>
              <span className="font-black">{formatMoney(o.totalCents, o.currency, locale)}</span>
              <span className="ms-auto flex gap-2">
                {(o.status === "pending" || o.status === "processing") && (
                  <button type="button" className="btn-primary !px-3 !py-2 text-sm" onClick={() => act({ action: "order.fulfil", orderId: o.id })}>
                    {ar ? "تنفيذ" : "Fulfil"}
                  </button>
                )}
                {o.status !== "refunded" && (
                  <button type="button" className="btn-ghost !px-3 !py-2 text-sm" onClick={() => act({ action: "order.refund", orderId: o.id })}>
                    {ar ? "استرداد" : "Refund"}
                  </button>
                )}
              </span>
            </div>
          ))}
          {data.orders.length === 0 && <p className="text-slate-500">{ar ? "لا طلبات بعد." : "No orders yet."}</p>}
        </div>
      )}

      {tab === "payments" && (
        <div className="space-y-4">
          {data.payments.map((p) => (
            <div key={p.id} className="card flex flex-wrap items-center gap-3 p-5">
              <span className="font-bold" dir="ltr">{p.userEmail}</span>
              <span>{p.method}</span>
              <span className="font-black">{formatMoney(p.amountCents, p.currency, locale)}</span>
              {p.proofName && <span className="text-sm text-slate-500" dir="ltr">{p.proofName}</span>}
              <span className="chip bg-slate-100 text-slate-700">{p.status}</span>
              {p.status === "pending" && (
                <span className="ms-auto flex gap-2">
                  <button type="button" className="btn-primary !px-3 !py-2 text-sm" onClick={() => act({ action: "payment.approve", paymentId: p.id })}>
                    <Check size={15} /> {ar ? "قبول" : "Approve"}
                  </button>
                  <button type="button" className="btn-ghost !px-3 !py-2 text-sm" onClick={() => act({ action: "payment.reject", paymentId: p.id })}>
                    <X size={15} /> {ar ? "رفض" : "Reject"}
                  </button>
                </span>
              )}
            </div>
          ))}
          {data.payments.length === 0 && <p className="text-slate-500">{ar ? "لا مدفوعات بعد." : "No payments yet."}</p>}
        </div>
      )}

      {tab === "coupons" && (
        <div className="space-y-6">
          <form className="card flex flex-wrap items-end gap-3 p-6" onSubmit={(e) => { e.preventDefault(); createCoupon(); }}>
            <label className="block"><span className="mb-2 block font-bold">{ar ? "الكود" : "Code"}</span>
              <input required value={couponCode} onChange={(e) => setCouponCode(e.target.value.toUpperCase())} className="input" dir="ltr" /></label>
            <label className="block"><span className="mb-2 block font-bold">{ar ? "خصم %" : "Discount %"}</span>
              <input required type="number" min="1" max="100" value={couponValue} onChange={(e) => setCouponValue(e.target.value)} className="input !w-28" dir="ltr" /></label>
            <button type="submit" className="btn-primary">{ar ? "إنشاء قسيمة" : "Create coupon"}</button>
          </form>
          <ul className="space-y-3">
            {data.coupons.map((c) => (
              <li key={c.code} className="card flex flex-wrap items-center gap-3 p-4">
                <code className="font-black" dir="ltr">{c.code}</code>
                <span>{c.kind === "percent" ? `${c.value}%` : formatMoney(c.value, "USD", locale)}</span>
                <span className="text-sm text-slate-500">{ar ? "الاستعمال" : "Used"}: {c.usedCount}{c.usageLimit ? ` / ${c.usageLimit}` : ""}</span>
                <span className="chip bg-emerald-100 text-emerald-700">{c.source}</span>
              </li>
            ))}
          </ul>
        </div>
      )}

      {tab === "customers" && (
        <ul className="space-y-3">
          {customers.map((o) => (
            <li key={o.userEmail} className="card flex flex-wrap items-center gap-3 p-4">
              <span className="font-bold" dir="ltr">{o.userEmail}</span>
              <span className="text-sm text-slate-500">
                {ar ? "طلبات" : "Orders"}: {data.orders.filter((x) => x.userEmail === o.userEmail).length}
              </span>
            </li>
          ))}
          {customers.length === 0 && <p className="text-slate-500">{ar ? "لا عملاء بعد." : "No customers yet."}</p>}
        </ul>
      )}

      {tab === "settings" && (
        <section className="card space-y-3 p-6 leading-8">
          <h2 className="text-xl font-black">{ar ? "إعدادات المتجر" : "Store settings"}</h2>
          <p className="text-slate-600">
            {ar
              ? "تُضبط هوية المتجر والعملة وهامش الربح ومفاتيح الموردين من متغيرات البيئة في Vercel (انظر .env.example وREADME)، فلا تظهر الأسرار في الواجهة أبدًا. هامش الربح الحالي يطبق تلقائيًا على أسعار المورد عند المزامنة والتسعير."
              : "Store identity, currency, margin and provider keys are set via Vercel environment variables (see .env.example and README) so secrets never reach the UI."}
          </p>
          <ul className="list-inside list-disc font-mono text-sm" dir="ltr">
            <li>STORE_MARGIN_PERCENT</li><li>STORE_CURRENCY</li>
            <li>GOODKEY_API_BASE_URL / GOODKEY_API_KEY</li>
            <li>NEXT_PUBLIC_SUPABASE_URL / SUPABASE_SERVICE_ROLE_KEY</li>
          </ul>
        </section>
      )}
    </div>
  );
}
