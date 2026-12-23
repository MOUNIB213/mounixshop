
"use client";
import Image from "next/image";
import Link from "next/link";
import { use } from "react";
import { ShoppingCart, Trash2 } from "lucide-react";
import { useCart } from "@/components/cart";
import { isLocale, t } from "@/lib/i18n";
import { formatMoney } from "@/lib/money";
import { notFound } from "next/navigation";

export default function CartPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = use(params);
  if (!isLocale(locale)) notFound();
  const dict = t(locale);
  const cart = useCart();
  return (
    <div className="mx-auto max-w-5xl px-4 py-12">
      <h1 className="flex items-center gap-3 text-4xl font-black text-navy-900"><ShoppingCart /> {dict.cart}</h1>
      {cart.lines.length === 0 ? (
        <div className="mt-16 text-center">
          <p className="text-xl font-bold text-slate-500">{dict.emptyCart}</p>
          <Link href={`/${locale}/products`} className="btn-primary mt-6">{dict.continueShopping}</Link>
        </div>
      ) : (
        <>
          <ul className="mt-10 space-y-4">
            {cart.lines.map((line) => (
              <li key={line.productId} className="card flex flex-wrap items-center gap-4 p-4">
                <Image src={line.image} alt="" width={96} height={64} className="rounded-2xl object-cover" />
                <div className="min-w-40 flex-1">
                  <p className="font-extrabold">{locale === "ar" ? line.nameAr : line.nameEn}</p>
                  <p className="font-bold text-electric-600">{formatMoney(line.priceCents, "USD", locale)}</p>
                </div>
                <input type="number" min={1} max={100} value={line.quantity} aria-label={dict.quantity}
                  onChange={(e) => cart.setQuantity(line.productId, Number(e.target.value))}
                  className="input !w-24" />
                <p className="w-28 text-end font-black">{formatMoney(line.priceCents * line.quantity, "USD", locale)}</p>
                <button type="button" onClick={() => cart.remove(line.productId)}
                  className="rounded-xl p-2 text-red-500 hover:bg-red-50" aria-label={dict.remove}><Trash2 size={18} /></button>
              </li>
            ))}
          </ul>
          <div className="card mt-8 flex flex-wrap items-center justify-between gap-4 p-6">
            <p className="text-2xl font-black">{dict.total}: {formatMoney(cart.subtotalCents, "USD", locale)}</p>
            <Link href={`/${locale}/checkout`} className="btn-primary !px-8 !py-4">{dict.checkout}</Link>
          </div>
        </>
      )}
    </div>
  );
}
