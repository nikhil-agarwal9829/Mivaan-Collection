"use client";

import { AnimatePresence, motion } from "framer-motion";
import {
  AlertTriangle,
  ExternalLink,
  FolderKanban,
  LayoutDashboard,
  LogOut,
  Package,
  PlusCircle,
  RefreshCw,
  Settings,
  Sparkles,
} from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { BrandLogo } from "@/components/BrandLogo";
import { CategoriesManager } from "@/components/admin/CategoriesManager";
import { ProductForm } from "@/components/admin/ProductForm";
import { ProductsManager } from "@/components/admin/ProductsManager";
import { SettingsManager } from "@/components/admin/SettingsManager";
import { adminFetch } from "@/components/admin/adminApi";
import { formatProductPrice } from "@/lib/format";
import type { Category, Product, SiteSettings } from "@/types/catalogue";

type AdminTab = "overview" | "products" | "add" | "categories" | "settings";

interface AdminDashboardShellProps {
  username: string;
  initialProducts: Product[];
  initialCategories: Category[];
  initialSettings: SiteSettings;
  githubConfigured: boolean;
  whatsappConfigured: boolean;
}

export function AdminDashboardShell({
  username,
  initialProducts,
  initialCategories,
  initialSettings,
  githubConfigured,
  whatsappConfigured,
}: AdminDashboardShellProps) {
  const router = useRouter();
  const [tab, setTab] = useState<AdminTab>("overview");
  const [products, setProducts] = useState<Product[]>(initialProducts);
  const [categories, setCategories] = useState<Category[]>(initialCategories);
  const [settings, setSettings] = useState<SiteSettings>(initialSettings);
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [refreshing, setRefreshing] = useState(false);
  const [toast, setToast] = useState("");

  function showToast(msg: string) {
    setToast(msg);
    setTimeout(() => setToast(""), 3500);
  }

  async function refreshFromServer() {
    setRefreshing(true);
    try {
      const data = await adminFetch<{
        products: Product[];
        categories: Category[];
      }>("/api/admin/products");
      setProducts(data.products);
      setCategories(data.categories);
    } catch {
      // ignore background refresh error
    } finally {
      setRefreshing(false);
    }
  }

  async function handleLogout() {
    await fetch("/api/admin/logout", {
      method: "POST",
      credentials: "same-origin",
    });
    router.refresh();
  }

  const availableCount = products.filter((p) => p.availability === "available").length;
  const outOfStockCount = products.filter(
    (p) => p.availability === "out_of_stock"
  ).length;
  const featuredCount = products.filter((p) => p.isFeatured).length;
  const recentProducts = [...products]
    .sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt))
    .slice(0, 5);

  const categoryNameMap = new Map(categories.map((c) => [c.id, c.name]));

  const navItems: { id: AdminTab; label: string; icon: typeof LayoutDashboard }[] = [
    { id: "overview", label: "Dashboard", icon: LayoutDashboard },
    { id: "products", label: "Products", icon: Package },
    { id: "add", label: editingProduct ? "Edit" : "Add", icon: PlusCircle },
    { id: "categories", label: "Categories", icon: FolderKanban },
    { id: "settings", label: "Settings", icon: Settings },
  ];

  return (
    <div className="min-h-screen bg-[var(--bg-cream)] pb-24 lg:pb-10">
      {/* Top Admin Header */}
      <header className="sticky top-0 z-30 border-b border-[var(--border-sand)] bg-[var(--bg-white)]/95 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6">
          <div className="flex items-center gap-3">
            <BrandLogo compact href="/" />
            <span className="rounded-full bg-[var(--bg-blush-soft)] px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-widest text-[var(--accent-espresso)]">
              Control
            </span>
          </div>

          <div className="flex items-center gap-2">
            <Link
              href="/"
              target="_blank"
              className="hidden sm:inline-flex items-center gap-1 rounded-full border border-[var(--border-sand)] px-3 py-1.5 text-xs font-medium text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]"
            >
              <span>View Store</span>
              <ExternalLink className="h-3 w-3" />
            </Link>
            <button
              type="button"
              onClick={refreshFromServer}
              disabled={refreshing}
              title="Refresh from GitHub"
              className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-[var(--border-sand)] bg-[var(--bg-cream)] text-[var(--ink-primary)]"
            >
              <RefreshCw className={`h-4 w-4 ${refreshing ? "animate-spin" : ""}`} />
            </button>
            <button
              type="button"
              onClick={handleLogout}
              className="inline-flex items-center gap-1.5 rounded-full border border-[var(--border-strong)] bg-[var(--bg-beige)] px-3.5 py-1.5 text-xs font-semibold text-[var(--ink-primary)]"
            >
              <LogOut className="h-3.5 w-3.5" />
              <span>Logout</span>
            </button>
          </div>
        </div>

        {/* Desktop Nav Tabs */}
        <div className="hidden lg:block border-t border-[var(--border-sand)] bg-[var(--bg-cream)]/60">
          <div className="mx-auto flex max-w-6xl items-center gap-2 px-6 py-2">
            {navItems.map((item) => {
              const Icon = item.icon;
              const active = tab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    if (item.id === "add" && tab !== "add") setEditingProduct(null);
                    setTab(item.id);
                  }}
                  className={`inline-flex items-center gap-2 rounded-full px-4 py-2 text-xs font-semibold transition ${
                    active
                      ? "bg-[var(--accent-espresso)] text-white"
                      : "text-[var(--ink-secondary)] hover:bg-[var(--bg-beige)]"
                  }`}
                >
                  <Icon className="h-4 w-4" />
                  <span>{item.label}</span>
                </button>
              );
            })}
            <span className="ml-auto text-xs text-[var(--ink-muted)]">
              Signed in as <strong>{username}</strong>
            </span>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="mx-auto max-w-4xl px-4 py-6 sm:px-6">
        {!githubConfigured && (
          <div className="mb-5 flex items-start gap-3 rounded-2xl border border-amber-300 bg-amber-50 p-4 text-xs text-amber-900">
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-700" />
            <div>
              <p className="font-semibold">GitHub Storage Not Connected</p>
              <p className="mt-0.5">
                You are viewing initial local seed data. Add{" "}
                <code>GITHUB_TOKEN</code>, <code>GITHUB_OWNER</code>, and{" "}
                <code>GITHUB_REPO</code> in environment variables before adding or
                editing products.
              </p>
            </div>
          </div>
        )}

        {toast && (
          <div className="mb-4 rounded-2xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs font-semibold text-emerald-800">
            {toast}
          </div>
        )}

        <AnimatePresence mode="wait">
          <motion.div
            key={tab + (editingProduct?.id || "")}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.2 }}
          >
            {tab === "overview" && (
              <div className="space-y-6">
                <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                  <div>
                    <h1 className="font-display text-3xl font-semibold text-[var(--ink-primary)]">
                      Boutique Overview
                    </h1>
                    <p className="text-xs text-[var(--ink-muted)]">
                      Manage Mivaan Collection live on GitHub
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setEditingProduct(null);
                      setTab("add");
                    }}
                    className="inline-flex items-center justify-center gap-2 rounded-full bg-[var(--accent-espresso)] px-5 py-3 text-xs font-semibold text-white shadow-sm"
                  >
                    <PlusCircle className="h-4 w-4" />
                    Add New Product
                  </button>
                </div>

                {/* Statistic Cards */}
                <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                  <div className="rounded-2xl border border-[var(--border-sand)] bg-[var(--bg-white)] p-4">
                    <p className="text-[11px] font-semibold uppercase tracking-wider text-[var(--ink-muted)]">
                      Total Products
                    </p>
                    <p className="mt-1 font-display text-3xl font-semibold text-[var(--ink-primary)]">
                      {products.length}
                    </p>
                  </div>

                  <div className="rounded-2xl border border-[var(--border-sand)] bg-[var(--bg-white)] p-4">
                    <p className="text-[11px] font-semibold uppercase tracking-wider text-[var(--ink-muted)]">
                      Total Categories
                    </p>
                    <p className="mt-1 font-display text-3xl font-semibold text-[var(--ink-primary)]">
                      {categories.length}
                    </p>
                  </div>

                  <div className="rounded-2xl border border-[var(--border-sand)] bg-[var(--bg-white)] p-4">
                    <p className="text-[11px] font-semibold uppercase tracking-wider text-[var(--ink-muted)]">
                      Available
                    </p>
                    <p className="mt-1 font-display text-3xl font-semibold text-[#1E8E4E]">
                      {availableCount}
                    </p>
                  </div>

                  <div className="rounded-2xl border border-[var(--border-sand)] bg-[var(--bg-white)] p-4">
                    <p className="text-[11px] font-semibold uppercase tracking-wider text-[var(--ink-muted)]">
                      Out of Stock
                    </p>
                    <p className="mt-1 font-display text-3xl font-semibold text-[var(--ink-secondary)]">
                      {outOfStockCount}
                    </p>
                  </div>

                  <div className="col-span-2 sm:col-span-2 rounded-2xl border border-[var(--border-sand)] bg-[var(--bg-blush-soft)]/55 p-4 flex items-center justify-between">
                    <div>
                      <p className="text-[11px] font-semibold uppercase tracking-wider text-[var(--accent-brown)]">
                        Featured Picks
                      </p>
                      <p className="mt-1 font-display text-3xl font-semibold text-[var(--ink-primary)]">
                        {featuredCount}
                      </p>
                    </div>
                    <Sparkles className="h-7 w-7 text-[var(--accent-rose)]" />
                  </div>
                </div>

                {/* Recently Added Products */}
                <div className="rounded-3xl border border-[var(--border-sand)] bg-[var(--bg-white)] p-4 sm:p-6 space-y-4">
                  <div className="flex items-center justify-between">
                    <h2 className="font-display text-xl font-semibold text-[var(--ink-primary)]">
                      Recently Added Products
                    </h2>
                    <button
                      type="button"
                      onClick={() => setTab("products")}
                      className="text-xs font-semibold text-[var(--accent-brown)]"
                    >
                      Manage All
                    </button>
                  </div>

                  {recentProducts.length === 0 ? (
                    <p className="text-xs text-[var(--ink-muted)]">
                      No products added yet. Tap &ldquo;Add New Product&rdquo; to
                      publish your first item.
                    </p>
                  ) : (
                    <div className="divide-y divide-[var(--border-sand)]">
                      {recentProducts.map((item) => (
                        <div
                          key={item.id}
                          className="flex items-center justify-between gap-3 py-3 first:pt-0 last:pb-0"
                        >
                          <div className="flex min-w-0 items-center gap-3">
                            <img
                              src={item.mainImage}
                              alt={item.name}
                              className="h-12 w-10 shrink-0 rounded-lg bg-[var(--bg-beige)] object-cover"
                            />
                            <div className="min-w-0">
                              <p className="truncate text-sm font-semibold text-[var(--ink-primary)]">
                                {item.name}
                              </p>
                              <p className="text-xs text-[var(--ink-muted)]">
                                {categoryNameMap.get(item.categoryId) || "Collection"} &bull;{" "}
                                {formatProductPrice(item)}
                              </p>
                            </div>
                          </div>
                          <button
                            type="button"
                            onClick={() => {
                              setEditingProduct(item);
                              setTab("add");
                            }}
                            className="shrink-0 rounded-full border border-[var(--border-sand)] px-3 py-1.5 text-xs font-semibold text-[var(--ink-primary)]"
                          >
                            Edit
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            )}

            {tab === "products" && (
              <ProductsManager
                products={products}
                categories={categories}
                onAddNew={() => {
                  setEditingProduct(null);
                  setTab("add");
                }}
                onEdit={(product) => {
                  setEditingProduct(product);
                  setTab("add");
                }}
                onDeleted={(deletedId) => {
                  setProducts((prev) => prev.filter((p) => p.id !== deletedId));
                  showToast("Product removed and unused photos cleaned up.");
                }}
              />
            )}

            {tab === "add" && (
              <div className="space-y-4">
                <div>
                  <h2 className="font-display text-2xl font-semibold text-[var(--ink-primary)]">
                    {editingProduct ? `Edit ${editingProduct.name}` : "Add New Product"}
                  </h2>
                  <p className="text-xs text-[var(--ink-muted)]">
                    Photos and product data save directly to your GitHub repository
                  </p>
                </div>

                <ProductForm
                  categories={categories}
                  initialProduct={editingProduct}
                  onCancel={
                    editingProduct
                      ? () => {
                          setEditingProduct(null);
                          setTab("products");
                        }
                      : undefined
                  }
                  onSuccess={(saved, isEdit) => {
                    if (isEdit) {
                      setProducts((prev) =>
                        prev.map((p) => (p.id === saved.id ? saved : p))
                      );
                      showToast(`Updated "${saved.name}" on GitHub.`);
                    } else {
                      setProducts((prev) => [saved, ...prev]);
                      showToast(`Published "${saved.name}" to boutique!`);
                    }
                    setEditingProduct(null);
                    setTab("products");
                  }}
                />
              </div>
            )}

            {tab === "categories" && (
              <CategoriesManager
                categories={categories}
                products={products}
                onRefresh={async () => {
                  await refreshFromServer();
                  showToast("Categories updated on GitHub.");
                }}
              />
            )}

            {tab === "settings" && (
              <SettingsManager
                initialSettings={settings}
                githubConfigured={githubConfigured}
                whatsappConfigured={whatsappConfigured}
                onSaved={(next) => {
                  setSettings(next);
                  showToast("Settings saved to GitHub.");
                }}
              />
            )}
          </motion.div>
        </AnimatePresence>
      </main>

      {/* Mobile Bottom Navigation Bar */}
      <nav
        aria-label="Admin navigation"
        className="fixed inset-x-0 bottom-0 z-40 border-t border-[var(--border-sand)] bg-[var(--bg-white)]/95 backdrop-blur-md lg:hidden"
      >
        <div className="mx-auto grid max-w-md grid-cols-5">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = tab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  if (item.id === "add" && tab !== "add") setEditingProduct(null);
                  setTab(item.id);
                }}
                className={`flex flex-col items-center justify-center gap-0.5 py-2.5 text-[10px] font-semibold transition ${
                  active ? "text-[var(--accent-espresso)]" : "text-[var(--ink-muted)]"
                }`}
              >
                <Icon
                  className={`h-5 w-5 ${
                    active ? "text-[var(--accent-espresso)]" : "text-[var(--ink-muted)]"
                  }`}
                />
                <span>{item.label}</span>
              </button>
            );
          })}
        </div>
      </nav>
    </div>
  );
}
