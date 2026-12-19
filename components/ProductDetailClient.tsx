"use client";

import { AnimatePresence, motion } from "framer-motion";
import {
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  MessageCircle,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { discountPercent, formatINR, formatProductPrice } from "@/lib/format";
import { buildProductWhatsappUrl } from "@/lib/whatsapp";
import type { Category, Product } from "@/types/catalogue";

interface ProductDetailClientProps {
  product: Product;
  category: Category;
  whatsappNumber: string;
}

export function ProductDetailClient({
  product,
  category,
  whatsappNumber,
}: ProductDetailClientProps) {
  const gallery = product.images.length > 0 ? product.images : [product.mainImage];
  const initialIndex = Math.max(0, gallery.indexOf(product.mainImage));
  const [activeIndex, setActiveIndex] = useState(initialIndex);
  const [selectedSize, setSelectedSize] = useState<string>(product.sizes[0] || "");
  const [selectedColour, setSelectedColour] = useState<string>(
    product.colours[0] || ""
  );

  const discount = discountPercent(product.price, product.originalPrice);
  const isAvailable = product.availability === "available";
  const waUrl = buildProductWhatsappUrl(
    whatsappNumber,
    product,
    category.name,
    selectedSize || undefined,
    selectedColour || undefined
  );

  function prevImage() {
    setActiveIndex((i) => (i - 1 + gallery.length) % gallery.length);
  }

  function nextImage() {
    setActiveIndex((i) => (i + 1) % gallery.length);
  }

  return (
    <div className="grid gap-8 lg:grid-cols-12 lg:gap-12">
      {/* Gallery Column */}
      <div className="space-y-3 lg:col-span-6">
        <div className="relative aspect-[3/4] w-full overflow-hidden rounded-3xl border border-[var(--border-sand)] bg-[var(--bg-beige)]">
          <AnimatePresence mode="wait">
            <motion.img
              key={gallery[activeIndex]}
              src={gallery[activeIndex]}
              alt={`${product.name} view ${activeIndex + 1}`}
              initial={{ opacity: 0.35, scale: 1.02 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0.35 }}
              transition={{ duration: 0.28 }}
              className="h-full w-full object-cover"
            />
          </AnimatePresence>

          {gallery.length > 1 && (
            <>
              <button
                type="button"
                onClick={prevImage}
                aria-label="Previous image"
                className="absolute top-1/2 left-3 inline-flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full bg-white/85 text-[var(--ink-primary)] shadow-sm backdrop-blur-xs transition hover:bg-white"
              >
                <ChevronLeft className="h-5 w-5" />
              </button>
              <button
                type="button"
                onClick={nextImage}
                aria-label="Next image"
                className="absolute top-1/2 right-3 inline-flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full bg-white/85 text-[var(--ink-primary)] shadow-sm backdrop-blur-xs transition hover:bg-white"
              >
                <ChevronRight className="h-5 w-5" />
              </button>
            </>
          )}
        </div>

        {gallery.length > 1 && (
          <div className="no-scrollbar flex gap-2.5 overflow-x-auto pb-1">
            {gallery.map((img, idx) => (
              <button
                key={img}
                type="button"
                onClick={() => setActiveIndex(idx)}
                className={`relative aspect-[3/4] w-16 shrink-0 overflow-hidden rounded-xl border-2 transition sm:w-20 ${
                  idx === activeIndex
                    ? "border-[var(--accent-espresso)]"
                    : "border-transparent opacity-70 hover:opacity-100"
                }`}
                aria-label={`View image ${idx + 1}`}
              >
                <img
                  src={img}
                  alt={`${product.name} thumbnail ${idx + 1}`}
                  className="h-full w-full object-cover"
                />
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Product Information Column */}
      <div className="space-y-6 lg:col-span-6 lg:py-2">
        <div className="space-y-2.5">
          <div className="flex flex-wrap items-center gap-2">
            <Link
              href={`/category/${category.slug}`}
              className="rounded-full bg-[var(--bg-beige)] px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.18em] text-[var(--accent-brown)] hover:bg-[var(--bg-blush-soft)]"
            >
              {category.name}
            </Link>

            {product.isFeatured && (
              <span className="inline-flex items-center gap-1 rounded-full bg-[var(--bg-blush-soft)] px-3 py-1 text-[11px] font-medium text-[var(--accent-espresso)]">
                <Sparkles className="h-3 w-3 text-[var(--accent-rose)]" />
                Featured
              </span>
            )}

            <span
              className={`inline-flex items-center gap-1 rounded-full px-3 py-1 text-[11px] font-semibold ${
                isAvailable
                  ? "bg-[#E8F6EE] text-[#1E8E4E]"
                  : "bg-[#231b17]/10 text-[var(--ink-secondary)]"
              }`}
            >
              <CheckCircle2 className="h-3 w-3" />
              {isAvailable ? "In Stock" : "Currently Sold Out"}
            </span>
          </div>

          <h1 className="font-display text-3xl font-semibold leading-tight text-[var(--ink-primary)] sm:text-4xl">
            {product.name}
          </h1>

          <div className="flex flex-wrap items-baseline gap-3 pt-1">
            <span className="font-display text-3xl font-semibold text-[var(--ink-primary)]">
              {formatProductPrice(product)}
            </span>

            {product.originalPrice && product.originalPrice > product.price && (
              <span className="text-base text-[var(--ink-muted)] line-through">
                {formatINR(product.originalPrice)}
              </span>
            )}

            {discount && (
              <span className="rounded-full bg-[var(--bg-blush)] px-2.5 py-0.5 text-xs font-semibold text-[var(--accent-espresso)]">
                Save {discount}%
              </span>
            )}
          </div>
        </div>

        <div className="border-y border-[var(--border-sand)] py-5">
          <p className="text-sm leading-relaxed text-[var(--ink-secondary)] whitespace-pre-line sm:text-base">
            {product.description}
          </p>
        </div>

        {/* Sizes */}
        {product.sizes.length > 0 && (
          <div className="space-y-2.5">
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[var(--ink-muted)]">
              Available Sizes
            </p>
            <div className="flex flex-wrap gap-2">
              {product.sizes.map((size) => (
                <button
                  key={size}
                  type="button"
                  onClick={() => setSelectedSize(size)}
                  className={`min-w-[44px] rounded-xl border px-3.5 py-2 text-xs font-semibold transition ${
                    selectedSize === size
                      ? "border-[var(--accent-espresso)] bg-[var(--accent-espresso)] text-white"
                      : "border-[var(--border-sand)] bg-[var(--bg-white)] text-[var(--ink-primary)] hover:border-[var(--border-strong)]"
                  }`}
                >
                  {size}
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Colours */}
        {product.colours.length > 0 && (
          <div className="space-y-2.5">
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[var(--ink-muted)]">
              Available Colours
            </p>
            <div className="flex flex-wrap gap-2">
              {product.colours.map((colour) => (
                <button
                  key={colour}
                  type="button"
                  onClick={() => setSelectedColour(colour)}
                  className={`rounded-full border px-4 py-2 text-xs font-medium transition ${
                    selectedColour === colour
                      ? "border-[var(--accent-espresso)] bg-[var(--bg-blush-soft)] text-[var(--accent-espresso)]"
                      : "border-[var(--border-sand)] bg-[var(--bg-white)] text-[var(--ink-secondary)] hover:border-[var(--border-strong)]"
                  }`}
                >
                  {colour}
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Prominent WhatsApp Enquiry CTA */}
        <div className="space-y-3 pt-2">
          <motion.a
            href={waUrl}
            target="_blank"
            rel="noopener noreferrer"
            whileTap={{ scale: 0.98 }}
            className="flex w-full items-center justify-center gap-2.5 rounded-full bg-[#1E8E4E] px-6 py-4 text-sm font-semibold text-white shadow-[0_12px_28px_-10px_rgba(30,142,78,0.6)] transition hover:bg-[#197841] sm:text-base"
          >
            <MessageCircle className="h-5 w-5" />
            <span>
              {isAvailable ? "Enquire / Order on WhatsApp" : "Enquire About Restock"}
            </span>
          </motion.a>

          <p className="flex items-center justify-center gap-1.5 text-center text-xs text-[var(--ink-muted)]">
            <ShieldCheck className="h-3.5 w-3.5 text-[var(--accent-brown)]" />
            Direct personal assistance from Mivaan Collection boutique
          </p>
        </div>
      </div>
    </div>
  );
}
