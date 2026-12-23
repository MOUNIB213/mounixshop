
"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { use, useEffect, useState } from "react";
import { BadgePercent, Landmark, Wallet } from "lucide-react";
import { useCart } from "@/components/cart";
import { isLocale, t } from "@/lib/i18n";
import { formatMoney } from "@/lib/money";
import { notFound } from "next/navigation";

export default function CheckoutPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = use(params);
  if (!isLocale(locale)) notFound();
  const dict = t(locale);
  const cart = useCart();
  const router = useRouter();
  const [coupon, setCoupon] = useState("");
  const [discount, setDiscount] = useState(0);
  const [method, setMethod] = useState<"wallet" | "manual">("wallet");
  const [balance, setBalance] = useState<number | null>(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [requestId] = useState(() => crypto.randomUUID());

  useEffect(() => {
    fetch("/api/wallet").then(async (r) => {
      if (r.status === 401) { router.push(`/${locale}/auth/login?next=checkout`); return; }
      const body = await r.json();
      if (body.ok) setBalance(body.data.balanceCents);
    }).catch(() => undefined);
  }, [locale, router]);

  const applyCoupon = async () => {
    setError("");
    const first = cart.lines[0];
    if (!first) return;
    const res = await fetch("/api/quote", {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ productId: first.productId, quantity: first.quantity, couponCode: coupon }),
    });
    const body = await res.json();
    if (body.ok) setDiscount(body.data.discountCents);
    else setError(locale === "ar" ? "كود الخصم غير صالح." : "Invalid coupon.");
  };

  const submit = async () => {
    setBusy(true); setError("");
    const res = await fetch("/api/orders", {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        items: cart.lines.map((l) => ({ productId: l.productId, quantity: l.quantity })),
        couponCode: coupon || undefined, paymentMethod: method, requestId,
      }),
    });
    const body = await res.json();
    setBusy(false);
    if (!body.ok) {
      setError(body.error === "insufficient_balance"
        ? (locale === "ar" ? "رصيد المحفظة غير كافٍ. أضف رصيدًا أولًا." : "Insufficient wallet balance.")
        : (locale === "ar" ? "تعذّر إنشاء الطلب. حاول مجددًا." : "Could not place the order."));
      return;
    }
    cart.clear();
    router.push(`/${locale}/account/orders/${body.data.publicId}`);
  };

  if (cart.lines.length === 0) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-20 text-center">
        <p className="text-xl font-bold text-slate-500">{dict.emptyCart}</p>
        <Link href={`/${locale}/products`} className="btn-primary mt-6">{dict.continueShopping}</Link>
      </div>
    );
  }
  return (
    <div className="mx-auto grid max-w-6xl gap-8 px-4 py-12 lg:grid-cols-[1fr_380px]">
      <div className="space-y-6">
        <h1 className="text-4xl font-black text-navy-900">{dict.checkout}</h1>
        <section className="card space-y-4 p-6">
          <h2 className="flex items-center gap-2 text-xl font-black"><BadgePercent className="text-electric-500" /> {dict.coupon}</h2>
          <div className="flex gap-2">
            <input value={coupon} onChange={(e) => setCoupon(e.target.value.toUpperCase())} className="input" placeholder="WELCOME10" />
            <button type="button" onClick={applyCoupon} className="btn-ghost shrink-0">{dict.apply}</button>
          </div>
          {discount > 0 && <p className="font-bold text-emerald-600">−{formatMoney(discount, "USD", locale)}</p>}
        </section>
        <section className="card space-y-4 p-6">
          <h2 className="text-xl font-black">{locale === "ar" ? "طريقة الدفع" : "Payment method"}</h2>
          <label className={`flex cursor-pointer items-center gap-3 rounded-2xl border p-4 ${method === "wallet" ? "border-electric-500 bg-mist-100" : "border-mist-200"}`}>
            <input type="radio" name="method" checked={method === "wallet"} onChange={() => setMethod("wallet")} className="accent-electric-500" />
            <Wallet className="text-electric-500" />
            <span className="font-bold">{dict.payWithWallet}</span>
            {balance != null && <span className="ms-auto font-black">{dict.balance}: {formatMoney(balance, "USD", locale)}</span>}
          </label>
          <label className={`flex cursor-pointer items-center gap-3 rounded-2xl border p-4 ${method === "manual" ? "border-electric-500 bg-mist-100" : "border-mist-200"}`}>
            <input type="radio" name="method" checked={method === "manual"} onChange={() => setMethod("manual")} className="accent-electric-500" />
            <Landmark className="text-electric-500" />
            <span className="font-bold">{dict.manualPayment}</span>
          </label>
          {method === "manual" && (
            <p className="text-sm leading-7 text-slate-600">
              {locale === "ar"
                ? "سيُنشأ الطلب بحالة الانتظار، ثم أضف رصيدًا من صفحة المحفظة مع إثبات الدفع ليراجعه المشرف ويُكمل التنفيذ."
                : "The order waits while you add funds with payment proof from the wallet page for admin review."}
            </p>
          )}
        </section>
        {error && <p role="alert" className="rounded-2xl bg-red-50 p-4 font-bold text-red-600">{error}</p>}
      </div>
      <aside className="card h-fit space-y-4 p-6">
        <h2 className="text-xl font-black">{dict.orders}</h2>
        {cart.lines.map((l) => (
          <div key={l.productId} className="flex justify-between gap-3 text-sm">
            <span>{locale === "ar" ? l.nameAr : l.nameEn} × {l.quantity}</span>
            <span className="font-bold">{formatMoney(l.priceCents * l.quantity, "USD", locale)}</span>
          </div>
        ))}
        {discount > 0 && (
          <div className="flex justify-between text-sm font-bold text-emerald-600">
            <span>{dict.coupon}</span><span>−{formatMoney(discount, "USD", locale)}</span>
          </div>
        )}
        <div className="border-t border-mist-200 pt-4 text-2xl font-black">
          {dict.total}: {formatMoney(Math.max(0, cart.subtotalCents - discount), "USD", locale)}
        </div>
        <button type="button" disabled={busy} onClick={submit} className="btn-primary w-full !py-4">
          {busy ? dict.processing : dict.confirm}
        </button>
      </aside>
    </div>
  );
}
