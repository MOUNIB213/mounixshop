
import Link from "next/link";
import { notFound } from "next/navigation";
import { ProductCard } from "@/components/product-card";
import { isLocale, t } from "@/lib/i18n";
import { filterCatalog, getCatalog } from "@/lib/services/catalog";

export default async function ProductsPage({
  params, searchParams,
}: {
  params: Promise<{ locale: string }>;
  searchParams: Promise<Record<string, string | undefined>>;
}) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const sp = await searchParams;
  const dict = t(locale);
  const { products, categories } = await getCatalog();
  const result = filterCatalog(products, {
    q: sp.q, category: sp.category, availableOnly: sp.available === "1",
    minPriceCents: sp.min ? Number(sp.min) * 100 : undefined,
    maxPriceCents: sp.max ? Number(sp.max) * 100 : undefined,
    sort: (sp.sort as "newest" | "price_asc" | "price_desc") ?? "newest",
    page: Number(sp.page ?? 1), pageSize: 12,
  });
  const buildHref = (patch: Record<string, string | undefined>) => {
    const next = new URLSearchParams();
    const merged = { ...sp, ...patch };
    Object.entries(merged).forEach(([k, v]) => { if (v) next.set(k, v); });
    return `/${locale}/products?${next.toString()}`;
  };
  return (
    <div className="mx-auto max-w-7xl px-4 py-12">
      <h1 className="text-4xl font-black text-navy-900">{dict.products}</h1>
      <div className="mt-8 flex flex-wrap items-center gap-2">
        <Link href={buildHref({ category: undefined, page: undefined })}
          className={`chip !px-4 !py-2 ${!sp.category ? "bg-electric-500 text-white" : "bg-mist-100 text-navy-900"}`}>{dict.all}</Link>
        {categories.map((c) => (
          <Link key={c.id} href={buildHref({ category: c.slug, page: undefined })}
            className={`chip !px-4 !py-2 ${sp.category === c.slug ? "bg-electric-500 text-white" : "bg-mist-100 text-navy-900"}`}>
            {locale === "ar" ? c.nameAr : c.nameEn}
          </Link>
        ))}
        <form className="ms-auto flex flex-wrap items-center gap-2" method="get">
          {sp.category && <input type="hidden" name="category" value={sp.category} />}
          {sp.q && <input type="hidden" name="q" value={sp.q} />}
          <input name="min" type="number" min="0" placeholder="Min $" defaultValue={sp.min} className="input !w-24 !py-2" aria-label="min price" />
          <input name="max" type="number" min="0" placeholder="Max $" defaultValue={sp.max} className="input !w-24 !py-2" aria-label="max price" />
          <label className="flex items-center gap-2 text-sm font-bold">
            <input type="checkbox" name="available" value="1" defaultChecked={sp.available === "1"} className="size-4 accent-electric-500" />
            {dict.filterAvailable}
          </label>
          <select name="sort" defaultValue={sp.sort ?? "newest"} className="input !w-auto !py-2" aria-label="sort">
            <option value="newest">{dict.sortNewest}</option>
            <option value="price_asc">{dict.sortPriceAsc}</option>
            <option value="price_desc">{dict.sortPriceDesc}</option>
          </select>
          <button className="btn-primary !px-4 !py-2" type="submit">{dict.apply}</button>
        </form>
      </div>
      {result.items.length === 0 ? (
        <p className="mt-16 text-center text-lg font-bold text-slate-500">
          {locale === "ar" ? "لا منتجات مطابقة. جرّب تخفيف عوامل التصفية." : "No matching products. Try fewer filters."}
        </p>
      ) : (
        <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {result.items.map((p) => <ProductCard key={p.id} product={p} locale={locale} />)}
        </div>
      )}
      {result.pages > 1 && (
        <nav className="mt-12 flex items-center justify-center gap-2" aria-label="pagination">
          {result.page > 1 && <Link className="btn-ghost !px-4 !py-2" href={buildHref({ page: String(result.page - 1) })}>{dict.previous}</Link>}
          <span className="font-bold">{result.page} / {result.pages}</span>
          {result.page < result.pages && <Link className="btn-ghost !px-4 !py-2" href={buildHref({ page: String(result.page + 1) })}>{dict.next}</Link>}
        </nav>
      )}
    </div>
  );
}
