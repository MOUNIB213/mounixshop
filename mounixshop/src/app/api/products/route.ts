
import { fail, ok } from "@/lib/api";
import { clientKey, rateLimit } from "@/lib/security";
import { filterCatalog, getCatalog } from "@/lib/services/catalog";

export async function GET(req: Request) {
  if (!rateLimit(clientKey(req, "products"), 120, 60000)) return fail("rate_limited", 429);
  const url = new URL(req.url);
  const { products, categories } = await getCatalog();
  const result = filterCatalog(products, {
    q: url.searchParams.get("q") ?? undefined,
    category: url.searchParams.get("category") ?? undefined,
    availableOnly: url.searchParams.get("available") === "1",
    minPriceCents: url.searchParams.get("min") ? Number(url.searchParams.get("min")) : undefined,
    maxPriceCents: url.searchParams.get("max") ? Number(url.searchParams.get("max")) : undefined,
    sort: (url.searchParams.get("sort") as "newest" | "price_asc" | "price_desc") ?? "newest",
    page: Number(url.searchParams.get("page") ?? 1),
    pageSize: Number(url.searchParams.get("pageSize") ?? 12),
  });
  return ok({ ...result, categories });
}
