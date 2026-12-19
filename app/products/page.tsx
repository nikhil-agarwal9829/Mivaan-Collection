import type { Metadata } from "next";
import Link from "next/link";
import { ChevronRight } from "lucide-react";
import { CatalogBrowser } from "@/components/CatalogBrowser";
import { FloatingWhatsApp } from "@/components/FloatingWhatsApp";
import { Footer } from "@/components/Footer";
import { Header } from "@/components/Header";
import {
  getCachedCategories,
  getCachedProducts,
  getCachedSettings,
  getPublicConfig,
} from "@/lib/catalogue";

export const revalidate = 60;

export const metadata: Metadata = {
  title: "All Products",
  description:
    "Search and filter the complete Mivaan Collection boutique catalogue across kurtis, co-ord sets, night suits, casual wear, and kids wear.",
};

export default async function AllProductsPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; category?: string }>;
}) {
  const sp = await searchParams;
  const [categories, products, settings] = await Promise.all([
    getCachedCategories(),
    getCachedProducts(),
    getCachedSettings(),
  ]);

  const activeCategories = categories.filter((c) => c.isActive);
  const { whatsappNumber } = getPublicConfig();

  return (
    <div className="flex min-h-screen flex-col">
      <Header categories={activeCategories} />

      <main className="flex-1">
        <section className="border-b border-[var(--border-sand)] bg-[var(--bg-beige)]/55">
          <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 sm:py-10">
            <nav
              aria-label="Breadcrumb"
              className="mb-4 flex items-center gap-1.5 text-xs text-[var(--ink-muted)]"
            >
              <Link href="/" className="hover:text-[var(--ink-primary)]">
                Home
              </Link>
              <ChevronRight className="h-3.5 w-3.5" />
              <span className="font-medium text-[var(--ink-primary)]">
                All Products
              </span>
            </nav>

            <h1 className="font-display text-3xl font-semibold text-[var(--ink-primary)] sm:text-4xl">
              Complete Collection
            </h1>
            <p className="mt-1.5 text-sm text-[var(--ink-secondary)]">
              Browse every piece across our boutique categories or filter by price
              and style.
            </p>
          </div>
        </section>

        <section className="mx-auto max-w-6xl px-4 py-8 sm:px-6 sm:py-10">
          <CatalogBrowser
            products={products}
            categories={activeCategories}
            whatsappNumber={whatsappNumber}
            initialCategorySlug={sp.category || "all"}
            initialQuery={sp.q || ""}
            lockCategory={false}
          />
        </section>
      </main>

      <Footer settings={settings} whatsappNumber={whatsappNumber} />
      <FloatingWhatsApp whatsappNumber={whatsappNumber} />
    </div>
  );
}
