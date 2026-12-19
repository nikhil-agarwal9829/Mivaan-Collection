"use client";

import { motion } from "framer-motion";
import { ArrowUpRight, MessageCircle } from "lucide-react";
import Link from "next/link";
import { discountPercent, formatINR, formatProductPrice } from "@/lib/format";
import { buildProductWhatsappUrl } from "@/lib/whatsapp";
import type { Product } from "@/types/catalogue";

interface ProductCardProps {
  product: Product;
  categoryName: string;
  whatsappNumber: string;
  index?: number;
}

export function ProductCard({
  product,
  categoryName,
  whatsappNumber,
  index = 0,
}: ProductCardProps) {
  const discount = discountPercent(product.price, product.originalPrice);
  const waUrl = buildProductWhatsappUrl(whatsappNumber, product, categoryName);
  const isOutOfStock = product.availability === "out_of_stock";

  return (
    <motion.article
      initial={{ opacity: 0, y: 14 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.15 }}
      transition={{ duration: 0.35, delay: Math.min(index * 0.05, 0.25) }}
      className="atelier-card group flex flex-col overflow-hidden rounded-2xl"
    >
      <Link
        href={`/product/${product.slug}`}
        className="relative block aspect-[3/4] w-full overflow-hidden bg-[var(--bg-beige)]"
      >
        <img
          src={product.mainImage}
          alt={product.name}
          loading="lazy"
          className="h-full w-full object-cover transition duration-500 group-hover:scale-[1.04]"
        />

        <div className="pointer-events-none absolute inset-x-2.5 top-2.5 flex items-start justify-between gap-1.5">
          {isOutOfStock ? (
            <span className="rounded-full bg-[#231b17]/85 px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wider text-white">
              Sold Out
            </span>
          ) : discount ? (
            <span className="rounded-full bg-[var(--bg-blush)] px-2.5 py-1 text-[10px] font-semibold text-[var(--accent-espresso)]">
              {discount}% Off
            </span>
          ) : product.isFeatured ? (
            <span className="rounded-full bg-white/90 px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wider text-[var(--accent-brown)] backdrop-blur-xs">
              Curated
            </span>
          ) : (
            <span />
          )}
        </div>
      </Link>

      <div className="flex flex-1 flex-col justify-between p-3 sm:p-4">
        <div className="space-y-1">
          <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-[var(--ink-muted)] truncate">
            {categoryName}
          </p>
          <Link href={`/product/${product.slug}`}>
            <h3 className="font-display text-base sm:text-lg font-semibold leading-snug text-[var(--ink-primary)] line-clamp-2 group-hover:text-[var(--accent-brown)] transition-colors">
              {product.name}
            </h3>
          </Link>
        </div>

        <div className="mt-3 space-y-2.5">
          <div className="flex flex-wrap items-baseline gap-1.5">
            <span className="text-sm sm:text-base font-semibold text-[var(--ink-primary)]">
              {formatProductPrice(product)}
            </span>
            {product.originalPrice && product.originalPrice > product.price && (
              <span className="text-xs text-[var(--ink-muted)] line-through">
                {formatINR(product.originalPrice)}
              </span>
            )}
          </div>

          <div className="flex items-center gap-1.5">
            <Link
              href={`/product/${product.slug}`}
              className="inline-flex flex-1 items-center justify-center gap-1 rounded-full border border-[var(--border-strong)] bg-[var(--bg-cream)] px-3 py-2 text-xs font-medium text-[var(--ink-primary)] transition hover:bg-[var(--accent-espresso)] hover:border-[var(--accent-espresso)] hover:text-white"
            >
              <span>View Details</span>
              <ArrowUpRight className="h-3.5 w-3.5" />
            </Link>
            <a
              href={waUrl}
              target="_blank"
              rel="noopener noreferrer"
              aria-label={`Enquire about ${product.name} on WhatsApp`}
              title="Enquire on WhatsApp"
              className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#E8F6EE] text-[#1E8E4E] transition hover:bg-[#1E8E4E] hover:text-white"
            >
              <MessageCircle className="h-4 w-4" />
            </a>
          </div>
        </div>
      </div>
    </motion.article>
  );
}
