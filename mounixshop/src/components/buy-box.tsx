
"use client";
import { useRouter } from "next/navigation";
import { Check, ShoppingCart, Zap } from "lucide-react";
import { useState } from "react";
import { t } from "@/lib/i18n";
import { formatMoney } from "@/lib/money";
import type { Locale, Product } from "@/lib/types";
import { useCart } from "./cart";

export function BuyBox({ product, locale }: { product: Product; locale: Locale }) {
  const dict = t(locale);
  const cart = useCart();
  const router = useRouter();
  const [quantity, setQuantity] = useState(product.minQty);
  const [added, setAdded] = useState(false);
  const add = () => cart.add({
    productId: product.id, slug: product.slug, nameAr: product.nameAr,
    nameEn: product.nameEn, image: product.image, priceCents: product.priceCents,
  }, quantity);
  return (
    <div className="card space-y-5 p-6">
      <div className="flex items-end gap-3">
        <span className="text-4xl font-black text-electric-600">{formatMoney(product.priceCents, product.currency, locale)}</span>
        {product.compareAtCents && (
          <span className="pb-1 text-lg text-slate-400 line-through">{formatMoney(product.compareAtCents, product.currency, locale)}</span>
        )}
      </div>
      <span className={`chip ${product.available ? "bg-emerald-100 text-emerald-700" : "bg-red-100 text-red-700"}`}>
        {product.available ? dict.available : dict.unavailable}
        {product.stock != null && ` · ${dict.stock}: ${product.stock}`}
      </span>
      {product.bonusQty > 0 && (
        <p className="flex items-center gap-2 font-bold text-amber-600"><Zap size={16} /> +{product.bonusQty * quantity} {dict.bonus}</p>
      )}
      <label className="block">
        <span className="mb-2 block font-bold">{dict.quantity}</span>
        <input type="number" min={product.minQty} max={product.maxQty} value={quantity}
          onChange={(e) => setQuantity(Math.min(product.maxQty, Math.max(product.minQty, Number(e.target.value) || product.minQty)))}
          className="input !w-32" />
      </label>
      <p className="text-lg font-black">{dict.total}: {formatMoney(product.priceCents * quantity, product.currency, locale)}</p>
      <div className="grid gap-3 sm:grid-cols-2">
        <button type="button" disabled={!product.available} className="btn-ghost"
          onClick={() => { add(); setAdded(true); setTimeout(() => setAdded(false), 1400); }}>
          {added ? <Check size={18} /> : <ShoppingCart size={18} />} {dict.addToCart}
        </button>
        <button type="button" disabled={!product.available} className="btn-primary"
          onClick={() => { add(); router.push(`/${locale}/checkout`); }}>
          <Zap size={18} /> {dict.buyNow}
        </button>
      </div>
    </div>
  );
}
