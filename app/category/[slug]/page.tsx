import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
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

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const categories = await getCachedCategories();
  const category = categories.find((c) => c.slug === slug && c.isActive);

  if (!category) {
    return {
      title: "Category Not Found",
    };
  }

  return {
    title: category.name,
    description:
      category.description ||
      `Browse ${category.name} at Mivaan Collection. View styles, prices, and enquire directly via WhatsApp.`,
    openGraph: {
      title: `${category.name} | Mivaan Collection`,
      description:
        category.description || `Explore ${category.name} at Mivaan Collection.`,
      images: category.image ? [{ url: category.image }] : undefined,
    },
  };
}

export default async function CategoryPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const [categories, products, settings] = await Promise.all([
    getCachedCategories(),
    getCachedProducts(),
    getCachedSettings(),
  ]);

  const activeCategories = categories.filter((c) => c.isActive);
  const category = activeCategories.find((c) => c.slug === slug);

  if (!category) {
    notFound();
  }

  const { whatsappNumber } = getPublicConfig();
  const isNewArrivals = category.slug === "new-arrivals";

  return (
    <div className="flex min-h-screen flex-col">
      <Header categories={activeCategories} />

      <main className="flex-1">
        {/* Category Header Banner */}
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
                {category.name}
              </span>
            </nav>

            <div className="flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
              <div className="max-w-2xl space-y-2">
                <p className="text-[11px] font-semibold uppercase tracking-[0.24em] text-[var(--accent-brown)]">
                  Mivaan Collection
                </p>
                <h1 className="font-display text-3xl font-semibold text-[var(--ink-primary)] sm:text-4xl">
                  {category.name}
                </h1>
                {category.description && (
                  <p className="text-sm leading-relaxed text-[var(--ink-secondary)]">
                    {category.description}
                  </p>
                )}
              </div>

              {category.image && (
                <div className="hidden h-24 w-24 shrink-0 overflow-hidden rounded-t-full rounded-b-xl border border-[var(--border-strong)] bg-[var(--bg-white)] p-1 sm:block">
                  <img
                    src={category.image}
                    alt={category.name}
                    className="h-full w-full rounded-t-full rounded-b-lg object-cover"
                  />
                </div>
              )}
            </div>
          </div>
        </section>

        <section className="mx-auto max-w-6xl px-4 py-8 sm:px-6 sm:py-10">
          <CatalogBrowser
            products={products}
            categories={activeCategories}
            whatsappNumber={whatsappNumber}
            initialCategorySlug={isNewArrivals ? "all" : category.slug}
            lockCategory={!isNewArrivals}
          />
        </section>
      </main>

      <Footer settings={settings} whatsappNumber={whatsappNumber} />
      <FloatingWhatsApp whatsappNumber={whatsappNumber} />
    </div>
  );
}
