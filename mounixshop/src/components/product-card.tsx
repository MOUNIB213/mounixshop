
"use client";
import Image from "next/image";
import Link from "next/link";
import { Check, ShoppingCart, Zap } from "lucide-react";
import { useState } from "react";
import { t } from "@/lib/i18n";
import { formatMoney } from "@/lib/money";
import type { Locale, Product } from "@/lib/types";
import { useCart } from "./cart";

export function ProductCard({ product, locale }: { product: Product; locale: Locale }) {
  const dict = t(locale);
  const cart = useCart();
  const [added, setAdded] = useState(false);
  const name = locale === "ar" ? product.nameAr : product.nameEn;
  return (
    <article className="card group overflow-hidden" data-reveal>
      <Link href={`/${locale}/products/${product.slug}`} className="block">
        <div className="relative aspect-[16/10] overflow-hidden bg-navy-900">
          <Image src={product.image} alt={name} fill sizes="(max-width:768px) 100vw, 33vw"
            className="object-cover transition duration-500 group-hover:scale-105" />
          <span className={`chip absolute start-3 top-3 ${product.available ? "bg-emerald-500 text-white" : "bg-red-500 text-white"}`}>
            {product.available ? dict.available : dict.unavailable}
          </span>
          {product.bonusQty > 0 && (
            <span className="chip absolute end-3 top-3 bg-amber-400 text-navy-950">
              <Zap size={12} /> +{product.bonusQty} {dict.bonus}
            </span>
          )}
        </div>
      </Link>
      <div className="space-y-3 p-5">
        <Link href={`/${locale}/products/${product.slug}`} className="line-clamp-2 min-h-12 font-extrabold text-navy-900 hover:text-electric-600">
          {name}
        </Link>
        <div className="flex items-end justify-between gap-2">
          <div>
            {product.compareAtCents && (
              <div className="text-sm text-slate-400 line-through">{formatMoney(product.compareAtCents, product.currency, locale)}</div>
            )}
            <div className="text-2xl font-black text-electric-600">{formatMoney(product.priceCents, product.currency, locale)}</div>
          </div>
          {product.stock != null && <span className="text-xs font-bold text-slate-500">{dict.stock}: {product.stock}</span>}
        </div>
        <button type="button" disabled={!product.available}
          className="btn-primary w-full"
          onClick={() => {
            cart.add({ productId: product.id, slug: product.slug, nameAr: product.nameAr, nameEn: product.nameEn, image: product.image, priceCents: product.priceCents });
            setAdded(true); setTimeout(() => setAdded(false), 1400);
          }}>
          {added ? <Check size={18} /> : <ShoppingCart size={18} />}
          {added ? "✓" : dict.addToCart}
        </button>
      </div>
    </article>
  );
}
