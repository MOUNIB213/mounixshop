
import Image from "next/image";
import Link from "next/link";
import { ArrowLeft, ArrowRight, BadgePercent, Headset, ShieldCheck, Zap } from "lucide-react";
import { ProductCard } from "@/components/product-card";
import { isLocale, t } from "@/lib/i18n";
import { getCatalog } from "@/lib/services/catalog";
import { notFound } from "next/navigation";

export default async function HomePage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const dict = t(locale);
  const { products, categories } = await getCatalog();
  const featured = products.filter((p) => p.featured).slice(0, 4);
  const best = [...products].sort((a, b) => (b.stock ?? 0) - (a.stock ?? 0)).slice(0, 4);
  const newest = [...products].sort((a, b) => b.updatedAt.localeCompare(a.updatedAt)).slice(0, 4);
  const Arrow = locale === "ar" ? ArrowLeft : ArrowRight;
  const trust = [
    { icon: Zap, label: dict.instantDelivery },
    { icon: ShieldCheck, label: dict.securePayment },
    { icon: Headset, label: dict.support },
    { icon: BadgePercent, label: dict.warranty },
  ];
  return (
    <>
      {/* Hero with scroll-parallax generated background */}
      <section className="relative overflow-hidden bg-navy-950 text-white" data-hero-timeline>
        <div className="absolute inset-0 overflow-hidden">
          <Image src="/images/hero.webp" alt="" fill priority sizes="100vw"
            className="parallax-img scale-110 object-cover opacity-70" data-parallax="14" />
          <div className="absolute inset-0 bg-gradient-to-l from-navy-950/90 via-navy-900/50 to-transparent" />
        </div>
        <div className="relative mx-auto max-w-7xl px-4 py-24 sm:py-32">
          <p data-hero-item className="chip bg-white/10 text-electric-400 ring-1 ring-white/20">
            <Zap size={14} /> MounixShop — {dict.tagline}
          </p>
          <h1 data-hero-item className="mt-6 max-w-2xl text-4xl font-black leading-tight sm:text-6xl">{dict.heroTitle}</h1>
          <p data-hero-item className="mt-5 max-w-xl text-lg leading-8 text-slate-200">{dict.heroSub}</p>
          <div data-hero-item className="mt-8 flex flex-wrap gap-3">
            <Link href={`/${locale}/products`} className="btn-primary !px-7 !py-4 text-lg">
              {dict.shopNow} <Arrow size={20} />
            </Link>
            <Link href={`/${locale}/auth/register`} className="btn-ghost !border-white/30 !bg-white/10 !px-7 !py-4 text-lg !text-white hover:!bg-white/20">
              {dict.register}
            </Link>
          </div>
          <ul data-hero-item className="mt-12 flex flex-wrap gap-x-8 gap-y-3 text-sm font-bold text-slate-200">
            {trust.map(({ icon: Icon, label }) => (
              <li key={label} className="flex items-center gap-2"><Icon size={18} className="text-electric-400" />{label}</li>
            ))}
          </ul>
        </div>
      </section>

      {/* Categories with parallax banners */}
      <section className="mx-auto max-w-7xl px-4 py-16">
        <h2 className="text-3xl font-black text-navy-900" data-reveal>{dict.categories}</h2>
        <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {categories.map((c) => (
            <Link key={c.id} href={`/${locale}/products?category=${c.slug}`}
              className="group relative block overflow-hidden rounded-3xl bg-navy-900" data-reveal>
              <div className="relative aspect-[4/3] overflow-hidden">
                <Image src={c.image} alt={locale === "ar" ? c.nameAr : c.nameEn} fill
                  sizes="(max-width:768px) 100vw, 25vw"
                  className="parallax-img scale-110 object-cover opacity-80 transition group-hover:opacity-100" data-parallax="10" />
                <div className="absolute inset-0 bg-gradient-to-t from-navy-950/90 to-transparent" />
                <span className="absolute bottom-4 start-4 flex items-center gap-2 text-xl font-black text-white">
                  {locale === "ar" ? c.nameAr : c.nameEn} <Arrow size={18} className="transition group-hover:-translate-x-1 rtl:group-hover:translate-x-1" />
                </span>
              </div>
            </Link>
          ))}
        </div>
      </section>

      {[
        { title: dict.featured, items: featured },
        { title: dict.bestSellers, items: best },
        { title: dict.newest, items: newest },
      ].map((section) => (
        <section key={section.title} className="mx-auto max-w-7xl px-4 py-8">
          <div className="flex items-center justify-between" data-reveal>
            <h2 className="text-3xl font-black text-navy-900">{section.title}</h2>
            <Link href={`/${locale}/products`} className="flex items-center gap-1 font-bold text-electric-600 hover:underline">
              {dict.all} <Arrow size={16} />
            </Link>
          </div>
          <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {section.items.map((p) => <ProductCard key={p.id} product={p} locale={locale} />)}
          </div>
        </section>
      ))}

      {/* Offers band with parallax background */}
      <section className="relative mt-16 overflow-hidden bg-navy-900 text-white">
        <div className="absolute inset-0 overflow-hidden">
          <Image src="/images/giftcards.webp" alt="" fill sizes="100vw"
            className="parallax-img scale-110 object-cover opacity-40" data-parallax="16" />
        </div>
        <div className="relative mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-6 px-4 py-16" data-reveal>
          <div>
            <h2 className="text-3xl font-black">{dict.offers}</h2>
            <p className="mt-2 text-slate-200">
              {locale === "ar" ? "استعمل كود WELCOME10 لخصم 10% على طلبك الأول." : "Use WELCOME10 for 10% off your first order."}
            </p>
          </div>
          <Link href={`/${locale}/products`} className="btn-primary !px-7 !py-4">{dict.shopNow}</Link>
        </div>
      </section>
    </>
  );
}
