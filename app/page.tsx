import { ArrowRight, MessageCircle, ShieldCheck, Sparkles, Truck } from "lucide-react";
import Link from "next/link";
import { CategoryGrid } from "@/components/CategoryGrid";
import { FloatingWhatsApp } from "@/components/FloatingWhatsApp";
import { Footer } from "@/components/Footer";
import { Header } from "@/components/Header";
import { HeroSection } from "@/components/HeroSection";
import { ProductCard } from "@/components/ProductCard";
import {
  getCachedCategories,
  getCachedProducts,
  getCachedSettings,
  getPublicConfig,
} from "@/lib/catalogue";
import { buildGeneralWhatsappUrl } from "@/lib/whatsapp";

export const revalidate = 60;

export default async function HomePage() {
  const [categories, products, settings] = await Promise.all([
    getCachedCategories(),
    getCachedProducts(),
    getCachedSettings(),
  ]);

  const { whatsappNumber } = getPublicConfig();
  const activeCategories = categories.filter((c) => c.isActive);
  const categoryMap = new Map(activeCategories.map((c) => [c.id, c]));

  const visibleProducts = products.filter((p) => categoryMap.has(p.categoryId));

  const productCounts: Record<string, number> = {};
  for (const p of visibleProducts) {
    productCounts[p.categoryId] = (productCounts[p.categoryId] || 0) + 1;
  }

  const featuredProducts = visibleProducts.filter((p) => p.isFeatured).slice(0, 8);
  const newArrivals = [...visibleProducts]
    .sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt))
    .slice(0, 8);

  return (
    <div className="flex min-h-screen flex-col">
      <Header categories={activeCategories} />

      <main className="flex-1">
        <HeroSection settings={settings} />

        {/* Boutique Values Strip */}
        <section className="border-b border-[var(--border-sand)] bg-[var(--bg-white)]/80 py-5">
          <div className="mx-auto grid max-w-6xl grid-cols-1 gap-4 px-4 sm:grid-cols-3 sm:px-6">
            <div className="flex items-center gap-3">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[var(--bg-blush-soft)] text-[var(--accent-brown)]">
                <Sparkles className="h-4 w-4" />
              </span>
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-[var(--ink-primary)]">
                  Curated Fabrics
                </p>
                <p className="text-xs text-[var(--ink-secondary)]">
                  Handpicked cottons, linens &amp; soft blends
                </p>
              </div>
            </div>
            <div className="flex items-center gap-3">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[var(--bg-beige)] text-[var(--accent-brown)]">
                <MessageCircle className="h-4 w-4" />
              </span>
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-[var(--ink-primary)]">
                  Direct WhatsApp Styling
                </p>
                <p className="text-xs text-[var(--ink-secondary)]">
                  Instant sizing help &amp; quick ordering
                </p>
              </div>
            </div>
            <div className="flex items-center gap-3">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[var(--bg-blush-soft)] text-[var(--accent-brown)]">
                <Truck className="h-4 w-4" />
              </span>
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-[var(--ink-primary)]">
                  Pan-India Dispatch
                </p>
                <p className="text-xs text-[var(--ink-secondary)]">
                  Carefully packed boutique delivery
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* Categories Section */}
        <section id="categories" className="mx-auto max-w-6xl px-4 py-12 sm:px-6 sm:py-16">
          <div className="mb-7 flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-[0.26em] text-[var(--accent-brown)]">
                Collections
              </p>
              <h2 className="font-display text-3xl font-semibold text-[var(--ink-primary)] sm:text-4xl">
                Shop by Category
              </h2>
            </div>
            <Link
              href="/products"
              className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-[0.16em] text-[var(--accent-brown)] hover:text-[var(--ink-primary)]"
            >
              <span>View All Pieces</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          <CategoryGrid categories={activeCategories} productCounts={productCounts} />
        </section>

        {/* Featured Products */}
        {featuredProducts.length > 0 && (
          <section className="border-y border-[var(--border-sand)] bg-[var(--bg-beige)]/40 py-12 sm:py-16">
            <div className="mx-auto max-w-6xl px-4 sm:px-6">
              <div className="mb-7 flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
                <div>
                  <p className="text-[11px] font-semibold uppercase tracking-[0.26em] text-[var(--accent-brown)]">
                    Atelier Picks
                  </p>
                  <h2 className="font-display text-3xl font-semibold text-[var(--ink-primary)] sm:text-4xl">
                    Featured Collection
                  </h2>
                </div>
                <Link
                  href="/products"
                  className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-[0.16em] text-[var(--accent-brown)] hover:text-[var(--ink-primary)]"
                >
                  <span>Explore All</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </div>

              <div className="grid grid-cols-2 gap-3 sm:gap-5 md:grid-cols-3 lg:grid-cols-4">
                {featuredProducts.map((product, index) => (
                  <ProductCard
                    key={product.id}
                    product={product}
                    categoryName={
                      categoryMap.get(product.categoryId)?.name || "Collection"
                    }
                    whatsappNumber={whatsappNumber}
                    index={index}
                  />
                ))}
              </div>
            </div>
          </section>
        )}

        {/* New Arrivals */}
        <section className="mx-auto max-w-6xl px-4 py-12 sm:px-6 sm:py-16">
          <div className="mb-7 flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-[0.26em] text-[var(--accent-brown)]">
                Just Landed
              </p>
              <h2 className="font-display text-3xl font-semibold text-[var(--ink-primary)] sm:text-4xl">
                New Arrivals
              </h2>
            </div>
            <Link
              href="/category/new-arrivals"
              className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-[0.16em] text-[var(--accent-brown)] hover:text-[var(--ink-primary)]"
            >
              <span>See All Arrivals</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          {newArrivals.length === 0 ? (
            <div className="rounded-3xl border border-dashed border-[var(--border-strong)] bg-[var(--bg-white)] p-10 text-center">
              <p className="font-display text-xl text-[var(--ink-primary)]">
                New seasonal pieces arriving shortly
              </p>
              <p className="mt-1 text-sm text-[var(--ink-secondary)]">
                Message us on WhatsApp to preview upcoming styles.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-2 gap-3 sm:gap-5 md:grid-cols-3 lg:grid-cols-4">
              {newArrivals.map((product, index) => (
                <ProductCard
                  key={product.id}
                  product={product}
                  categoryName={
                    categoryMap.get(product.categoryId)?.name || "Collection"
                  }
                  whatsappNumber={whatsappNumber}
                  index={index}
                />
              ))}
            </div>
          )}
        </section>

        {/* Boutique WhatsApp Concierge Banner */}
        <section className="mx-auto max-w-6xl px-4 pb-14 sm:px-6">
          <div className="relative overflow-hidden rounded-3xl border border-[var(--border-strong)] bg-gradient-to-br from-[var(--bg-blush-soft)] via-[var(--bg-white)] to-[var(--bg-beige)] p-7 sm:p-10">
            <div className="flex flex-col items-start justify-between gap-6 md:flex-row md:items-center">
              <div className="max-w-xl space-y-2">
                <p className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.22em] text-[var(--accent-brown)]">
                  <ShieldCheck className="h-3.5 w-3.5" />
                  Personal Boutique Assistance
                </p>
                <h2 className="font-display text-2xl font-semibold text-[var(--ink-primary)] sm:text-3xl">
                  Need help picking the right size or shade?
                </h2>
                <p className="text-sm text-[var(--ink-secondary)]">
                  Chat directly with Mivaan Collection on WhatsApp for fabric details,
                  real photos, and instant order assistance.
                </p>
              </div>
              <a
                href={buildGeneralWhatsappUrl(whatsappNumber)}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex shrink-0 items-center gap-2 rounded-full bg-[#1E8E4E] px-6 py-3.5 text-sm font-semibold text-white shadow-sm transition hover:bg-[#197841]"
              >
                <MessageCircle className="h-4 w-4" />
                Message on WhatsApp
              </a>
            </div>
          </div>
        </section>
      </main>

      <Footer settings={settings} whatsappNumber={whatsappNumber} />
      <FloatingWhatsApp whatsappNumber={whatsappNumber} />
    </div>
  );
}
