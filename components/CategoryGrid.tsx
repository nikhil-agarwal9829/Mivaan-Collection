"use client";

import { motion } from "framer-motion";
import { ArrowRight } from "lucide-react";
import Link from "next/link";
import type { Category } from "@/types/catalogue";

interface CategoryGridProps {
  categories: Category[];
  productCounts: Record<string, number>;
}

export function CategoryGrid({ categories, productCounts }: CategoryGridProps) {
  const active = categories.filter((c) => c.isActive);

  if (active.length === 0) {
    return (
      <div className="rounded-3xl border border-dashed border-[var(--border-strong)] bg-[var(--bg-white)] p-10 text-center">
        <p className="font-display text-xl text-[var(--ink-primary)]">
          Collections are being curated
        </p>
        <p className="mt-1 text-sm text-[var(--ink-secondary)]">
          Check back soon for our newest seasonal categories.
        </p>
      </div>
    );
  }

  return (
    <div className="grid grid-cols-2 gap-3.5 sm:gap-5 md:grid-cols-3 lg:grid-cols-4">
      {active.map((cat, index) => {
        const count =
          cat.slug === "new-arrivals"
            ? Object.values(productCounts).reduce((a, b) => a + b, 0)
            : productCounts[cat.id] || 0;

        return (
          <motion.div
            key={cat.id}
            initial={{ opacity: 0, y: 16 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.12 }}
            transition={{ duration: 0.35, delay: Math.min(index * 0.04, 0.24) }}
          >
            <Link
              href={`/category/${cat.slug}`}
              className="atelier-card group block overflow-hidden rounded-2xl p-2 sm:p-2.5"
            >
              <div className="relative aspect-[4/5] w-full overflow-hidden rounded-t-[100px] rounded-b-xl bg-[var(--bg-beige)]">
                <img
                  src={cat.image}
                  alt={cat.name}
                  loading="lazy"
                  className="h-full w-full object-cover transition duration-500 group-hover:scale-[1.05]"
                />
                <span className="absolute top-2.5 left-2.5 rounded-full bg-[var(--bg-white)]/90 px-2 py-0.5 text-[10px] font-semibold tracking-widest text-[var(--accent-brown)] backdrop-blur-xs">
                  {String(index + 1).padStart(2, "0")}
                </span>
              </div>

              <div className="px-1.5 pt-3 pb-1.5">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="font-display text-base sm:text-lg font-semibold text-[var(--ink-primary)] truncate group-hover:text-[var(--accent-brown)] transition-colors">
                    {cat.name}
                  </h3>
                  <ArrowRight className="h-3.5 w-3.5 shrink-0 text-[var(--ink-muted)] transition-transform group-hover:translate-x-0.5 group-hover:text-[var(--accent-brown)]" />
                </div>
                <p className="mt-0.5 text-[11px] text-[var(--ink-muted)]">
                  {count} {count === 1 ? "piece" : "pieces"}
                </p>
              </div>
            </Link>
          </motion.div>
        );
      })}
    </div>
  );
}
