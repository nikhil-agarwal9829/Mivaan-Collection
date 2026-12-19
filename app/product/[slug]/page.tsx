import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ChevronRight } from "lucide-react";
import { FloatingWhatsApp } from "@/components/FloatingWhatsApp";
import { Footer } from "@/components/Footer";
import { Header } from "@/components/Header";
import { ProductCard } from "@/components/ProductCard";
import { ProductDetailClient } from "@/components/ProductDetailClient";
import {
  getCachedCategories,
  getCachedProducts,
  getCachedSettings,
  getPublicConfig,
} from "@/lib/catalogue";
import { formatProductPrice } from "@/lib/format";

export const revalidate = 60;

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const [products, categories] = await Promise.all([
    getCachedProducts(),
    getCachedCategories(),
  ]);

  const product = products.find((p) => p.slug === slug);
  if (!product) {
    return { title: "Product Not Found" };
  }
  const cat = categories.find((c) => c.id === product.categoryId);
  const priceText = formatProductPrice(product);

  return {
    title: product.name,
    description: `${product.name} (${priceText})${
      cat ? ` in ${cat.name}` : ""
    } — ${product.description.slice(0, 130)}`,
    openGraph: {
      title: `${product.name} | Mivaan Collection`,
      description: `${priceText} — ${product.description.slice(0, 140)}`,
      images: product.mainImage ? [{ url: product.mainImage }] : undefined,
    },
  };
}

export default async function ProductDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const [products, categories, settings] = await Promise.all([
    getCachedProducts(),
    getCachedCategories(),
    getCachedSettings(),
  ]);

  const activeCategories = categories.filter((c) => c.isActive);
  const product = products.find((p) => p.slug === slug);

  if (!product) {
    notFound();
  }

  const category = activeCategories.find((c) => c.id === product.categoryId);
  if (!category) {
    notFound();
  }

  const { whatsappNumber } = getPublicConfig();

  const relatedProducts = products
    .filter((p) => p.id !== product.id && p.categoryId === product.categoryId)
    .slice(0, 4);

  return (
    <div className="flex min-h-screen flex-col">
      <Header categories={activeCategories} />

      <main className="flex-1">
        <div className="mx-auto max-w-6xl px-4 py-6 sm:px-6 sm:py-10">
          <nav
            aria-label="Breadcrumb"
            className="mb-6 flex flex-wrap items-center gap-1.5 text-xs text-[var(--ink-muted)]"
          >
            <Link href="/" className="hover:text-[var(--ink-primary)]">
              Home
            </Link>
            <ChevronRight className="h-3.5 w-3.5" />
            <Link
              href={`/category/${category.slug}`}
              className="hover:text-[var(--ink-primary)]"
            >
              {category.name}
            </Link>
            <ChevronRight className="h-3.5 w-3.5" />
            <span className="font-medium text-[var(--ink-primary)] truncate max-w-[200px] sm:max-w-none">
              {product.name}
            </span>
          </nav>

          <ProductDetailClient
            product={product}
            category={category}
            whatsappNumber={whatsappNumber}
          />

          {relatedProducts.length > 0 && (
            <section className="mt-14 border-t border-[var(--border-sand)] pt-10">
              <div className="mb-6 flex items-end justify-between">
                <div>
                  <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-[var(--accent-brown)]">
                    More in {category.name}
                  </p>
                  <h2 className="font-display text-2xl font-semibold text-[var(--ink-primary)] sm:text-3xl">
                    You May Also Like
                  </h2>
                </div>
                <Link
                  href={`/category/${category.slug}`}
                  className="text-xs font-semibold uppercase tracking-wider text-[var(--accent-brown)] hover:text-[var(--ink-primary)]"
                >
                  View All
                </Link>
              </div>

              <div className="grid grid-cols-2 gap-3 sm:gap-5 md:grid-cols-4">
                {relatedProducts.map((rel, index) => (
                  <ProductCard
                    key={rel.id}
                    product={rel}
                    categoryName={category.name}
                    whatsappNumber={whatsappNumber}
                    index={index}
                  />
                ))}
              </div>
            </section>
          )}
        </div>
      </main>

      <Footer settings={settings} whatsappNumber={whatsappNumber} />
      <FloatingWhatsApp whatsappNumber={whatsappNumber} />
    </div>
  );
}
