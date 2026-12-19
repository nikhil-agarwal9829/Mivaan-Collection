"use client";

import { Edit3, Plus, Search, Trash2 } from "lucide-react";
import { useMemo, useState } from "react";
import { adminFetch } from "@/components/admin/adminApi";
import { formatProductPrice } from "@/lib/format";
import type { Category, Product } from "@/types/catalogue";

interface ProductsManagerProps {
  products: Product[];
  categories: Category[];
  onEdit: (product: Product) => void;
  onAddNew: () => void;
  onDeleted: (deletedId: string) => void;
}

export function ProductsManager({
  products,
  categories,
  onEdit,
  onAddNew,
  onDeleted,
}: ProductsManagerProps) {
  const [search, setSearch] = useState("");
  const [filterCat, setFilterCat] = useState("all");
  const [confirmTarget, setConfirmTarget] = useState<Product | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState("");

  const categoryMap = useMemo(() => {
    const map = new Map<string, Category>();
    for (const c of categories) map.set(c.id, c);
    return map;
  }, [categories]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return products.filter((p) => {
      if (filterCat !== "all" && p.categoryId !== filterCat) return false;
      if (q) {
        const catName = categoryMap.get(p.categoryId)?.name || "";
        return `${p.name} ${catName}`.toLowerCase().includes(q);
      }
      return true;
    });
  }, [products, filterCat, search, categoryMap]);

  async function confirmDelete() {
    if (!confirmTarget) return;
    setDeleting(true);
    setError("");
    try {
      await adminFetch(`/api/admin/products/${confirmTarget.id}`, {
        method: "DELETE",
      });
      onDeleted(confirmTarget.id);
      setConfirmTarget(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to delete product.");
    } finally {
      setDeleting(false);
    }
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-3">
        <div>
          <h2 className="font-display text-2xl font-semibold text-[var(--ink-primary)]">
            Products ({products.length})
          </h2>
          <p className="text-xs text-[var(--ink-muted)]">
            Tap Edit to update details/photos, or Delete to remove from GitHub
          </p>
        </div>
        <button
          type="button"
          onClick={onAddNew}
          className="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-[var(--accent-espresso)] px-4 py-2.5 text-xs font-semibold text-white"
        >
          <Plus className="h-4 w-4" />
          Add
        </button>
      </div>

      <div className="flex flex-col gap-2.5 sm:flex-row">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[var(--ink-muted)]" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search products..."
            className="w-full rounded-full border border-[var(--border-sand)] bg-[var(--bg-white)] py-2.5 pr-4 pl-10 text-sm focus:border-[var(--accent-brown)] focus:outline-none"
          />
        </div>

        <select
          value={filterCat}
          onChange={(e) => setFilterCat(e.target.value)}
          className="rounded-full border border-[var(--border-sand)] bg-[var(--bg-white)] px-4 py-2.5 text-xs font-medium focus:border-[var(--accent-brown)] focus:outline-none"
        >
          <option value="all">All Categories</option>
          {categories
            .filter((c) => c.slug !== "new-arrivals")
            .map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
        </select>
      </div>

      {error && (
        <div className="rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-xs text-red-800">
          {error}
        </div>
      )}

      {filtered.length === 0 ? (
        <div className="rounded-3xl border border-dashed border-[var(--border-strong)] bg-[var(--bg-white)] p-8 text-center text-sm text-[var(--ink-secondary)]">
          No products match your filter.
        </div>
      ) : (
        <div className="space-y-3">
          {filtered.map((product) => {
            const catName =
              categoryMap.get(product.categoryId)?.name || "Uncategorized";
            return (
              <div
                key={product.id}
                className="flex items-center gap-3 rounded-2xl border border-[var(--border-sand)] bg-[var(--bg-white)] p-3"
              >
                <img
                  src={product.mainImage}
                  alt={product.name}
                  className="h-20 w-16 shrink-0 rounded-xl bg-[var(--bg-beige)] object-cover"
                />
                <div className="min-w-0 flex-1 space-y-1">
                  <div className="flex items-center gap-1.5">
                    <span className="truncate text-[10px] font-semibold uppercase tracking-wider text-[var(--ink-muted)]">
                      {catName}
                    </span>
                    {product.isFeatured && (
                      <span className="rounded-full bg-[var(--bg-blush-soft)] px-2 py-0.5 text-[10px] font-semibold text-[var(--accent-espresso)]">
                        Featured
                      </span>
                    )}
                  </div>
                  <p className="truncate font-display text-base font-semibold text-[var(--ink-primary)]">
                    {product.name}
                  </p>
                  <div className="flex items-center gap-2 text-xs">
                    <span className="font-semibold text-[var(--ink-primary)]">
                      {formatProductPrice(product)}
                    </span>
                    <span
                      className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                        product.availability === "available"
                          ? "bg-[#E8F6EE] text-[#1E8E4E]"
                          : "bg-stone-100 text-stone-600"
                      }`}
                    >
                      {product.availability === "available" ? "Available" : "Out of Stock"}
                    </span>
                  </div>
                </div>

                <div className="flex shrink-0 flex-col gap-1.5 sm:flex-row">
                  <button
                    type="button"
                    onClick={() => onEdit(product)}
                    className="inline-flex items-center justify-center gap-1 rounded-xl border border-[var(--border-strong)] bg-[var(--bg-cream)] px-3 py-2 text-xs font-semibold text-[var(--ink-primary)] hover:bg-[var(--bg-beige)]"
                  >
                    <Edit3 className="h-3.5 w-3.5" />
                    <span>Edit</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmTarget(product)}
                    className="inline-flex items-center justify-center gap-1 rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-xs font-semibold text-red-700 hover:bg-red-100"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    <span>Delete</span>
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {confirmTarget && (
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/45 p-4 sm:items-center">
          <div className="w-full max-w-sm rounded-3xl bg-[var(--bg-white)] p-6 shadow-2xl space-y-4">
            <h3 className="font-display text-2xl font-semibold text-[var(--ink-primary)]">
              Delete Product?
            </h3>
            <p className="text-xs leading-relaxed text-[var(--ink-secondary)]">
              Are you sure you want to delete{" "}
              <strong className="text-[var(--ink-primary)]">
                {confirmTarget.name}
              </strong>
              ? Any images no longer used by other products will also be removed
              from GitHub.
            </p>
            <div className="flex gap-2.5 pt-2">
              <button
                type="button"
                disabled={deleting}
                onClick={() => setConfirmTarget(null)}
                className="flex-1 rounded-full border border-[var(--border-strong)] py-2.5 text-xs font-semibold text-[var(--ink-primary)]"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={deleting}
                onClick={confirmDelete}
                className="flex-1 rounded-full bg-red-600 py-2.5 text-xs font-semibold text-white hover:bg-red-700 disabled:opacity-60"
              >
                {deleting ? "Deleting..." : "Yes, Delete"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
