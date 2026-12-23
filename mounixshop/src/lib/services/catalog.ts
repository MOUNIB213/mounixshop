
import { unstable_cache } from "next/cache";
import { hasSupabase } from "../env";
import { activeProvider } from "../providers/registry";
import { store } from "../store";
import { supabaseAdmin } from "../supabase/server";
import type { Category, Product } from "../types";

/**
 * Catalog read path: Supabase `products` cache table when configured
 * (synced from providers by admin sync), otherwise the active provider
 * directly. Cached 5 minutes; admin sync revalidates the tag.
 */
export const getCatalog = unstable_cache(
  async (): Promise<{ products: Product[]; categories: Category[] }> => {
    if (hasSupabase) {
      const admin = supabaseAdmin();
      if (admin) {
        const [{ data: products }, { data: categories }] = await Promise.all([
          admin.from("products").select("*").eq("visible", true).order("created_at", { ascending: false }),
          admin.from("categories").select("*").order("sort"),
        ]);
        if (products && products.length > 0) {
          return {
            products: products.map(mapDbProduct),
            categories: (categories ?? []).map((c) => ({
              id: c.id, slug: c.slug, nameAr: c.name_ar, nameEn: c.name_en,
              image: c.image ?? "/images/hero.webp", sort: c.sort ?? 0,
            })),
          };
        }
      }
    }
    const provider = activeProvider();
    const [products, categories] = await Promise.all([provider.listProducts(), provider.listCategories()]);
    return {
      categories,
      products: products.map((p) => {
        const o = store.productOverrides.get(p.id);
        return o ? { ...p, visible: o.visible ?? p.visible, priceCents: o.priceCents ?? p.priceCents } : p;
      }).filter((p) => p.visible),
    };
  },
  ["catalog"], { revalidate: 300, tags: ["catalog"] },
);

export function mapDbProduct(r: Record<string, unknown>): Product {
  return {
    id: String(r.id), providerId: String(r.provider_id),
    providerProductId: String(r.provider_product_id), slug: String(r.slug),
    nameAr: String(r.name_ar), nameEn: String(r.name_en),
    descriptionAr: String(r.description_ar ?? ""), descriptionEn: String(r.description_en ?? ""),
    image: String(r.image ?? "/images/hero.webp"), categorySlug: String(r.category_slug ?? "general"),
    type: r.type as Product["type"],
    providerPriceCents: Number(r.provider_price_cents), priceCents: Number(r.price_cents),
    compareAtCents: r.compare_at_cents != null ? Number(r.compare_at_cents) : undefined,
    currency: String(r.currency ?? "USD"), minQty: Number(r.min_qty ?? 1), maxQty: Number(r.max_qty ?? 100),
    packSize: r.pack_size != null ? Number(r.pack_size) : undefined,
    available: Boolean(r.available), stock: r.stock != null ? Number(r.stock) : undefined,
    bonusQty: Number(r.bonus_qty ?? 0), deliveryMethod: r.delivery_method as Product["deliveryMethod"],
    featured: Boolean(r.featured), visible: Boolean(r.visible), updatedAt: String(r.updated_at),
  };
}

export interface CatalogQuery {
  q?: string; category?: string; availableOnly?: boolean;
  minPriceCents?: number; maxPriceCents?: number;
  sort?: "newest" | "price_asc" | "price_desc"; page?: number; pageSize?: number;
}
export function filterCatalog(products: Product[], query: CatalogQuery) {
  let rows = [...products];
  if (query.q) {
    const needle = query.q.toLowerCase();
    rows = rows.filter((p) =>
      p.nameAr.includes(query.q!) || p.nameEn.toLowerCase().includes(needle) ||
      p.id.toLowerCase().includes(needle) || p.providerProductId.toLowerCase().includes(needle));
  }
  if (query.category) rows = rows.filter((p) => p.categorySlug === query.category);
  if (query.availableOnly) rows = rows.filter((p) => p.available);
  if (query.minPriceCents != null) rows = rows.filter((p) => p.priceCents >= query.minPriceCents!);
  if (query.maxPriceCents != null) rows = rows.filter((p) => p.priceCents <= query.maxPriceCents!);
  if (query.sort === "price_asc") rows.sort((a, b) => a.priceCents - b.priceCents);
  else if (query.sort === "price_desc") rows.sort((a, b) => b.priceCents - a.priceCents);
  else rows.sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
  const pageSize = Math.min(query.pageSize ?? 12, 48);
  const page = Math.max(query.page ?? 1, 1);
  return { items: rows.slice((page - 1) * pageSize, page * pageSize), total: rows.length, page, pageSize, pages: Math.max(1, Math.ceil(rows.length / pageSize)) };
}
