
import Image from "next/image";
import { notFound } from "next/navigation";
import { Headset, ShieldCheck, Zap } from "lucide-react";
import { BuyBox } from "@/components/buy-box";
import { ProductCard } from "@/components/product-card";
import { isLocale, t } from "@/lib/i18n";
import { getCatalog } from "@/lib/services/catalog";

export default async function ProductPage({ params }: { params: Promise<{ locale: string; slug: string }> }) {
  const { locale, slug } = await params;
  if (!isLocale(locale)) notFound();
  const dict = t(locale);
  const { products } = await getCatalog();
  const product = products.find((p) => p.slug === slug);
  if (!product) notFound();
  const related = products.filter((p) => p.categorySlug === product.categorySlug && p.id !== product.id).slice(0, 4);
  const name = locale === "ar" ? product.nameAr : product.nameEn;
  return (
    <div className="mx-auto max-w-7xl px-4 py-12">
      <div className="grid gap-10 lg:grid-cols-2">
        <div className="relative aspect-[16/11] overflow-hidden rounded-[2rem] bg-navy-900" data-reveal>
          <Image src={product.image} alt={name} fill priority sizes="(max-width:1024px) 100vw, 50vw"
            className="parallax-img scale-110 object-cover" data-parallax="8" />
        </div>
        <div className="space-y-6">
          <h1 className="text-4xl font-black leading-tight text-navy-900">{name}</h1>
          <p className="leading-8 text-slate-600">{locale === "ar" ? product.descriptionAr : product.descriptionEn}</p>
          <ul className="flex flex-wrap gap-4 text-sm font-bold text-navy-900">
            <li className="flex items-center gap-2"><Zap size={16} className="text-electric-500" />{dict.instantDelivery}</li>
            <li className="flex items-center gap-2"><ShieldCheck size={16} className="text-electric-500" />{dict.securePayment}</li>
            <li className="flex items-center gap-2"><Headset size={16} className="text-electric-500" />{dict.support}</li>
          </ul>
          <BuyBox product={product} locale={locale} />
        </div>
      </div>
      {related.length > 0 && (
        <section className="mt-20">
          <h2 className="text-3xl font-black text-navy-900">{locale === "ar" ? "منتجات ذات صلة" : "Related products"}</h2>
          <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {related.map((p) => <ProductCard key={p.id} product={p} locale={locale} />)}
          </div>
        </section>
      )}
    </div>
  );
}
