import { NextRequest, NextResponse } from "next/server";
import { getCachedCategories, getCachedProducts } from "@/lib/catalogue";
import { GitHubStorageError } from "@/lib/github";

export const runtime = "nodejs";

export async function GET(req: NextRequest) {
  try {
    const [products, categories] = await Promise.all([
      getCachedProducts(),
      getCachedCategories(),
    ]);

    const activeCategoryMap = new Map(
      categories.filter((c) => c.isActive).map((c) => [c.id, c])
    );

    const { searchParams } = req.nextUrl;
    const categorySlug = searchParams.get("category")?.trim().toLowerCase() || "";
    const query = searchParams.get("q")?.trim().toLowerCase() || "";
    const minPriceRaw = searchParams.get("minPrice");
    const maxPriceRaw = searchParams.get("maxPrice");
    const availability = searchParams.get("availability")?.trim() || "";
    const featuredOnly = searchParams.get("featured") === "true";
    const sort = searchParams.get("sort")?.trim() || "latest";

    const minPrice = minPriceRaw ? Number(minPriceRaw) : null;
    const maxPrice = maxPriceRaw ? Number(maxPriceRaw) : null;

    let filtered = products.filter((product) => {
      const cat = activeCategoryMap.get(product.categoryId);
      if (!cat) return false;

      if (categorySlug && categorySlug !== "all" && categorySlug !== "new-arrivals") {
        if (cat.slug.toLowerCase() !== categorySlug && cat.id.toLowerCase() !== categorySlug) {
          return false;
        }
      }

      if (featuredOnly && !product.isFeatured) return false;

      if (availability === "available" || availability === "out_of_stock") {
        if (product.availability !== availability) return false;
      }

      const effectivePrice = product.minPrice ?? product.price;
      const effectiveMax = product.maxPrice ?? product.price;
      if (minPrice !== null && !Number.isNaN(minPrice) && effectiveMax < minPrice) {
        return false;
      }
      if (maxPrice !== null && !Number.isNaN(maxPrice) && effectivePrice > maxPrice) {
        return false;
      }

      if (query) {
        const haystack = `${product.name} ${product.description} ${cat.name}`.toLowerCase();
        if (!haystack.includes(query)) return false;
      }

      return true;
    });

    filtered = [...filtered].sort((a, b) => {
      if (sort === "price_asc") {
        return (a.minPrice ?? a.price) - (b.minPrice ?? b.price);
      }
      if (sort === "price_desc") {
        return (b.minPrice ?? b.price) - (a.minPrice ?? a.price);
      }
      return Date.parse(b.createdAt) - Date.parse(a.createdAt);
    });

    return NextResponse.json({ products: filtered });
  } catch (err) {
    if (err instanceof GitHubStorageError) {
      return NextResponse.json({ error: err.userMessage }, { status: err.status });
    }
    return NextResponse.json({ error: "Failed to load products." }, { status: 500 });
  }
}
