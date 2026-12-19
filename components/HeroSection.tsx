"use client";

import { motion } from "framer-motion";
import { ArrowDown, Sparkles } from "lucide-react";
import Link from "next/link";
import type { SiteSettings } from "@/types/catalogue";

interface HeroSectionProps {
  settings: SiteSettings;
}

export function HeroSection({ settings }: HeroSectionProps) {
  function scrollToCategories() {
    const el = document.getElementById("categories");
    if (el) {
      el.scrollIntoView({ behavior: "smooth" });
    }
  }

  return (
    <section className="relative overflow-hidden border-b border-[var(--border-sand)] bg-gradient-to-b from-[var(--bg-cream)] via-[var(--bg-beige)]/45 to-[var(--bg-cream)]">
      {/* Subtle decorative blush aura */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-24 right-[-10%] h-72 w-72 rounded-full bg-[var(--bg-blush)]/45 blur-3xl"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute bottom-0 left-[-8%] h-64 w-64 rounded-full bg-[var(--bg-beige)]/80 blur-3xl"
      />

      <div className="relative mx-auto grid max-w-6xl items-center gap-8 px-4 py-8 sm:px-6 sm:py-12 lg:grid-cols-12 lg:gap-12 lg:py-16">
        {/* Editorial Copy */}
        <motion.div
          initial={{ opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
          className="order-2 space-y-5 text-center lg:order-1 lg:col-span-6 lg:text-left"
        >
          <div className="inline-flex items-center gap-2 rounded-full border border-[var(--border-strong)] bg-[var(--bg-white)]/80 px-3.5 py-1.5 text-[11px] font-semibold uppercase tracking-[0.22em] text-[var(--accent-brown)]">
            <Sparkles className="h-3.5 w-3.5 text-[var(--accent-rose)]" />
            <span>Curated Fashion Boutique</span>
          </div>

          <h1 className="font-display text-4xl font-semibold leading-[1.08] tracking-tight text-[var(--ink-primary)] sm:text-5xl lg:text-[3.4rem]">
            {settings.heroTitle}
          </h1>

          <p className="mx-auto max-w-md text-sm leading-relaxed text-[var(--ink-secondary)] sm:text-base lg:mx-0">
            {settings.heroSubtitle}
          </p>

          <div className="flex flex-wrap items-center justify-center gap-3 pt-1 lg:justify-start">
            <motion.button
              type="button"
              onClick={scrollToCategories}
              whileTap={{ scale: 0.97 }}
              className="inline-flex items-center gap-2 rounded-full bg-[var(--accent-espresso)] px-6 py-3.5 text-sm font-medium text-white shadow-sm transition hover:bg-[var(--accent-brown)]"
            >
              <span>Explore Collection</span>
              <ArrowDown className="h-4 w-4" />
            </motion.button>

            <Link
              href="/category/new-arrivals"
              className="inline-flex items-center gap-2 rounded-full border border-[var(--border-strong)] bg-[var(--bg-white)] px-6 py-3.5 text-sm font-medium text-[var(--ink-primary)] transition hover:bg-[var(--bg-blush-soft)]"
            >
              New Arrivals
            </Link>
          </div>
        </motion.div>

        {/* Signature Arch Boutique Visual Frame */}
        <motion.div
          initial={{ opacity: 0, scale: 0.96 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.6, delay: 0.1, ease: [0.22, 1, 0.36, 1] }}
          className="order-1 flex justify-center lg:order-2 lg:col-span-6"
        >
          <div className="relative w-full max-w-[340px] sm:max-w-[400px]">
            <div className="overflow-hidden rounded-t-[200px] rounded-b-3xl border border-[var(--border-strong)] bg-[var(--bg-beige)] p-2.5 shadow-[0_24px_60px_-24px_rgba(62,42,32,0.28)]">
              <div className="aspect-[4/5] w-full overflow-hidden rounded-t-[190px] rounded-b-2xl bg-[var(--bg-beige)]">
                <img
                  src={settings.heroImage}
                  alt={settings.brandName}
                  className="h-full w-full object-cover"
                />
              </div>
            </div>

            <div className="absolute -bottom-3 -left-2 sm:-left-5 rounded-2xl border border-[var(--border-sand)] bg-[var(--bg-white)]/95 px-4 py-2.5 shadow-md backdrop-blur-xs">
              <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-[var(--ink-muted)]">
                Atelier Edit
              </p>
              <p className="font-display text-base font-semibold text-[var(--ink-primary)]">
                Handpicked Everyday Elegance
              </p>
            </div>
          </div>
        </motion.div>
      </div>
    </section>
  );
}
