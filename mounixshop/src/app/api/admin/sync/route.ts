
import { revalidateTag } from "next/cache";
import { errorStatus, fail, ok } from "@/lib/api";
import { requireAdmin } from "@/lib/auth";
import { hasSupabase } from "@/lib/env";
import { activeProvider } from "@/lib/providers/registry";
import { logAdmin } from "@/lib/store";
import { supabaseAdmin } from "@/lib/supabase/server";

/** Sync provider catalog into Supabase cache tables + revalidate storefront. */
export async function POST() {
  try {
    const admin = await requireAdmin();
    const provider = activeProvider();
    const [products, categories] = await Promise.all([provider.listProducts(), provider.listCategories()]);
    let persisted = 0;
    if (hasSupabase) {
      const db = supabaseAdmin();
      if (db) {
        await db.from("categories").upsert(categories.map((c) => ({
          slug: c.slug, name_ar: c.nameAr, name_en: c.nameEn, image: c.image, sort: c.sort,
        })), { onConflict: "slug" });
        const { error } = await db.from("products").upsert(products.map((p) => ({
          provider_id: p.providerId, provider_product_id: p.providerProductId, slug: p.slug,
          name_ar: p.nameAr, name_en: p.nameEn, description_ar: p.descriptionAr,
          description_en: p.descriptionEn, image: p.image, category_slug: p.categorySlug,
          type: p.type, provider_price_cents: p.providerPriceCents, price_cents: p.priceCents,
          currency: p.currency, min_qty: p.minQty, max_qty: p.maxQty, pack_size: p.packSize ?? null,
          available: p.available, stock: p.stock ?? null, bonus_qty: p.bonusQty,
          delivery_method: p.deliveryMethod, featured: p.featured, visible: p.visible,
          updated_at: new Date().toISOString(),
        })), { onConflict: "provider_id,provider_product_id" });
        if (error) return fail("sync_persist_failed", 500);
        persisted = products.length;
        await db.from("provider_sync_logs").insert({
          provider_id: provider.id, products_count: products.length, status: "success",
        });
      }
    }
    revalidateTag("catalog", "max");
    logAdmin(admin.email, "provider.sync", `${provider.id}: ${products.length} products`);
    return ok({ provider: provider.id, products: products.length, categories: categories.length, persisted });
  } catch (e) {
    const message = e instanceof Error ? e.message : "sync_failed";
    return fail(message, errorStatus(message));
  }
}
