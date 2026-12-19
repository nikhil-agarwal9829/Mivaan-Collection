"use client";

import { SlidersHorizontal, Search, X } from "lucide-react";
import { useMemo, useState } from "react";
import { ProductCard } from "@/components/ProductCard";
import type { Category, Product } from "@/types/catalogue";

interface CatalogBrowserProps {
  products: Product[];
  categories: Category[];
  whatsappNumber: string;
  initialCategorySlug?: string;
  initialQuery?: string;
  lockCategory?: boolean;
}

type SortOption = "latest" | "price_asc" | "price_desc";

export function CatalogBrowser({
  products,
  categories,
  whatsappNumber,
  initialCategorySlug = "all",
  initialQuery = "",
  lockCategory = false,
}: CatalogBrowserProps) {
  const activeCategories = useMemo(
    () => categories.filter((c) => c.isActive),
    [categories]
  );

  const categoryById = useMemo(() => {
    const map = new Map<string, Category>();
    for (const c of activeCategories) {
      map.set(c.id, c);
    }
    return map;
  }, [activeCategories]);

  const [selectedCategory, setSelectedCategory] = useState(initialCategorySlug);
  const [query, setQuery] = useState(initialQuery);
  const [minPrice, setMinPrice] = useState("");
  const [maxPrice, setMaxPrice] = useState("");
  const [availability, setAvailability] = useState<"all" | "available" | "out_of_stock">("all");
  const [sort, setSort] = useState<SortOption>("latest");
  const [filtersOpen, setFiltersOpen] = useState(false);

  const filteredProducts = useMemo(() => {
    const q = query.trim().toLowerCase();
    const min = minPrice.trim() ? Number(minPrice) : null;
    const max = maxPrice.trim() ? Number(maxPrice) : null;

    const list = products.filter((p) => {
      const cat = categoryById.get(p.categoryId);
      if (!cat) return false;

      if (
        selectedCategory &&
        selectedCategory !== "all" &&
        selectedCategory !== "new-arrivals"
      ) {
        if (cat.slug !== selectedCategory && cat.id !== selectedCategory) {
          return false;
        }
      }

      if (availability !== "all" && p.availability !== availability) {
        return false;
      }

      const low = p.minPrice ?? p.price;
      const high = p.maxPrice ?? p.price;
      if (min !== null && !Number.isNaN(min) && high < min) return false;
      if (max !== null && !Number.isNaN(max) && low > max) return false;

      if (q) {
        const hay = `${p.name} ${p.description} ${cat.name} ${p.colours.join(" ")}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }

      return true;
    });

    return [...list].sort((a, b) => {
      if (sort === "price_asc") {
        return (a.minPrice ?? a.price) - (b.minPrice ?? b.price);
      }
      if (sort === "price_desc") {
        return (b.minPrice ?? b.price) - (a.minPrice ?? a.price);
      }
      return Date.parse(b.createdAt) - Date.parse(a.createdAt);
    });
  }, [
    products,
    categoryById,
    selectedCategory,
    availability,
    minPrice,
    maxPrice,
    query,
    sort,
  ]);

  const activeFilterCount =
    (minPrice ? 1 : 0) +
    (maxPrice ? 1 : 0) +
    (availability !== "all" ? 1 : 0) +
    (!lockCategory && selectedCategory !== "all" ? 1 : 0);

  function resetFilters() {
    if (!lockCategory) setSelectedCategory("all");
    setQuery("");
    setMinPrice("");
    setMaxPrice("");
    setAvailability("all");
    setSort("latest");
  }

  return (
    <div className="space-y-5">
      {/* Search + Sort + Filter Controls */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[var(--ink-muted)]" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search by name, fabric, colour..."
            aria-label="Search products"
            className="w-full rounded-full border border-[var(--border-sand)] bg-[var(--bg-white)] py-2.5 pr-9 pl-10 text-sm text-[var(--ink-primary)] placeholder:text-[var(--ink-muted)] focus:border-[var(--accent-brown)] focus:outline-none"
          />
          {query && (
            <button
              type="button"
              onClick={() => setQuery("")}
              className="absolute top-1/2 right-3 -translate-y-1/2 text-[var(--ink-muted)] hover:text-[var(--ink-primary)]"
              aria-label="Clear search"
            >
              <X className="h-4 w-4" />
            </button>
          )}
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setFiltersOpen((prev) => !prev)}
            className="inline-flex items-center gap-2 rounded-full border border-[var(--border-sand)] bg-[var(--bg-white)] px-4 py-2.5 text-xs font-medium text-[var(--ink-primary)] transition hover:border-[var(--border-strong)]"
          >
            <SlidersHorizontal className="h-3.5 w-3.5 text-[var(--accent-brown)]" />
            <span>Filters</span>
            {activeFilterCount > 0 && (
              <span className="inline-flex h-4 min-w-4 items-center justify-center rounded-full bg-[var(--accent-espresso)] px-1 text-[10px] text-white">
                {activeFilterCount}
              </span>
            )}
          </button>

          <select
            value={sort}
            onChange={(e) => setSort(e.target.value as SortOption)}
            aria-label="Sort products"
            className="rounded-full border border-[var(--border-sand)] bg-[var(--bg-white)] px-4 py-2.5 text-xs font-medium text-[var(--ink-primary)] focus:border-[var(--accent-brown)] focus:outline-none"
          >
            <option value="latest">Latest First</option>
            <option value="price_asc">Price: Low to High</option>
            <option value="price_desc">Price: High to Low</option>
          </select>
        </div>
      </div>

      {/* Category Pills (when browsing all products) */}
      {!lockCategory && (
        <div className="no-scrollbar flex items-center gap-2 overflow-x-auto pb-1">
          <button
            type="button"
            onClick={() => setSelectedCategory("all")}
            className={`shrink-0 rounded-full px-4 py-1.5 text-xs font-medium transition ${
              selectedCategory === "all"
                ? "bg-[var(--accent-espresso)] text-white"
                : "border border-[var(--border-sand)] bg-[var(--bg-white)] text-[var(--ink-secondary)] hover:border-[var(--border-strong)]"
            }`}
          >
            All
          </button>
          {activeCategories
            .filter((c) => c.slug !== "new-arrivals")
            .map((cat) => (
              <button
                key={cat.id}
                type="button"
                onClick={() => setSelectedCategory(cat.slug)}
                className={`shrink-0 rounded-full px-4 py-1.5 text-xs font-medium transition ${
                  selectedCategory === cat.slug
                    ? "bg-[var(--accent-espresso)] text-white"
                    : "border border-[var(--border-sand)] bg-[var(--bg-white)] text-[var(--ink-secondary)] hover:border-[var(--border-strong)]"
                }`}
              >
                {cat.name}
              </button>
            ))}
        </div>
      )}

      {/* Expandable Filter Panel */}
      {filtersOpen && (
        <div className="grid gap-3 rounded-2xl border border-[var(--border-sand)] bg-[var(--bg-white)] p-4 sm:grid-cols-4">
          <div>
            <label className="mb-1 block text-[11px] font-semibold uppercase tracking-wider text-[var(--ink-muted)]">
              Min Price (&#8377;)
            </label>
            <input
              type="number"
              min="0"
              inputMode="numeric"
              value={minPrice}
              onChange={(e) => setMinPrice(e.target.value)}
              placeholder="e.g. 300"
              className="w-full rounded-xl border border-[var(--border-sand)] bg-[var(--bg-cream)] px-3 py-2 text-sm focus:border-[var(--accent-brown)] focus:outline-none"
            />
          </div>

          <div>
            <label className="mb-1 block text-[11px] font-semibold uppercase tracking-wider text-[var(--ink-muted)]">
              Max Price (&#8377;)
            </label>
            <input
              type="number"
              min="0"
              inputMode="numeric"
              value={maxPrice}
              onChange={(e) => setMaxPrice(e.target.value)}
              placeholder="e.g. 2500"
              className="w-full rounded-xl border border-[var(--border-sand)] bg-[var(--bg-cream)] px-3 py-2 text-sm focus:border-[var(--accent-brown)] focus:outline-none"
            />
          </div>

          <div>
            <label className="mb-1 block text-[11px] font-semibold uppercase tracking-wider text-[var(--ink-muted)]">
              Availability
            </label>
            <select
              value={availability}
              onChange={(e) =>
                setAvailability(e.target.value as "all" | "available" | "out_of_stock")
              }
              className="w-full rounded-xl border border-[var(--border-sand)] bg-[var(--bg-cream)] px-3 py-2 text-sm focus:border-[var(--accent-brown)] focus:outline-none"
            >
              <option value="all">All Pieces</option>
              <option value="available">Available Now</option>
              <option value="out_of_stock">Sold Out</option>
            </select>
          </div>

          <div className="flex items-end">
            <button
              type="button"
              onClick={resetFilters}
              className="w-full rounded-xl border border-[var(--border-strong)] bg-[var(--bg-beige)] px-4 py-2 text-xs font-semibold text-[var(--ink-primary)] transition hover:bg-[var(--bg-blush-soft)]"
            >
              Reset All Filters
            </button>
          </div>
        </div>
      )}

      {/* Results Count */}
      <div className="flex items-center justify-between text-xs text-[var(--ink-muted)]">
        <span>
          Showing {filteredProducts.length}{" "}
          {filteredProducts.length === 1 ? "product" : "products"}
        </span>
      </div>

      {/* Product Grid or Empty State */}
      {filteredProducts.length === 0 ? (
        <div className="rounded-3xl border border-dashed border-[var(--border-strong)] bg-[var(--bg-white)] px-6 py-14 text-center">
          <p className="font-display text-2xl font-semibold text-[var(--ink-primary)]">
            No matching pieces found
          </p>
          <p className="mx-auto mt-2 max-w-md text-sm text-[var(--ink-secondary)]">
            Try clearing your search or price filters, or message us directly on
            WhatsApp for custom boutique requests.
          </p>
          <button
            type="button"
            onClick={resetFilters}
            className="mt-5 rounded-full bg-[var(--accent-espresso)] px-5 py-2.5 text-xs font-medium text-white transition hover:bg-[var(--accent-brown)]"
          >
            Reset Filters
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-2 gap-3 sm:gap-5 md:grid-cols-3 lg:grid-cols-4">
          {filteredProducts.map((product, index) => (
            <ProductCard
              key={product.id}
              product={product}
              categoryName={categoryById.get(product.categoryId)?.name || "Collection"}
              whatsappNumber={whatsappNumber}
              index={index}
            />
          ))}
        </div>
      )}
    </div>
  );
}
