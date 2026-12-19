"use client";

import { AnimatePresence, motion } from "framer-motion";
import { Menu, Search, Sparkles, X } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { BrandLogo } from "@/components/BrandLogo";
import type { Category } from "@/types/catalogue";

interface HeaderProps {
  categories: Category[];
}

export function Header({ categories }: HeaderProps) {
  const [menuOpen, setMenuOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [query, setQuery] = useState("");
  const router = useRouter();

  const activeCategories = categories.filter((c) => c.isActive);

  function handleSearchSubmit(e: FormEvent) {
    e.preventDefault();
    const trimmed = query.trim();
    setSearchOpen(false);
    setMenuOpen(false);
    if (trimmed) {
      router.push(`/products?q=${encodeURIComponent(trimmed)}`);
    } else {
      router.push("/products");
    }
  }

  return (
    <header className="sticky top-0 z-40 border-b border-[var(--border-sand)] bg-[var(--bg-cream)]/92 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => setMenuOpen(true)}
            className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-[var(--border-sand)] bg-[var(--bg-white)] text-[var(--ink-primary)] transition hover:border-[var(--border-strong)] lg:hidden"
            aria-label="Open navigation menu"
          >
            <Menu className="h-5 w-5" />
          </button>
          <BrandLogo />
        </div>

        {/* Desktop Navigation */}
        <nav
          aria-label="Main navigation"
          className="hidden lg:flex items-center gap-7 text-sm font-medium text-[var(--ink-secondary)]"
        >
          <Link href="/" className="transition hover:text-[var(--ink-primary)]">
            Home
          </Link>
          <Link
            href="/#categories"
            className="transition hover:text-[var(--ink-primary)]"
          >
            Categories
          </Link>
          <Link
            href="/category/new-arrivals"
            className="inline-flex items-center gap-1.5 transition hover:text-[var(--ink-primary)]"
          >
            <Sparkles className="h-3.5 w-3.5 text-[var(--accent-rose)]" />
            New Arrivals
          </Link>
          <Link
            href="/products"
            className="transition hover:text-[var(--ink-primary)]"
          >
            All Products
          </Link>
          <Link
            href="/#contact"
            className="transition hover:text-[var(--ink-primary)]"
          >
            Contact
          </Link>
        </nav>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setSearchOpen((prev) => !prev)}
            className="inline-flex h-10 items-center gap-2 rounded-full border border-[var(--border-sand)] bg-[var(--bg-white)] px-3.5 text-sm font-medium text-[var(--ink-primary)] transition hover:border-[var(--border-strong)]"
            aria-label="Search collection"
            aria-expanded={searchOpen}
          >
            <Search className="h-4 w-4 text-[var(--accent-brown)]" />
            <span className="hidden sm:inline">Search</span>
          </button>
        </div>
      </div>

      {/* Expandable Search Bar */}
      <AnimatePresence>
        {searchOpen && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="overflow-hidden border-t border-[var(--border-sand)] bg-[var(--bg-white)]"
          >
            <form
              onSubmit={handleSearchSubmit}
              className="mx-auto flex max-w-3xl items-center gap-2 px-4 py-3 sm:px-6"
            >
              <Search className="h-4 w-4 shrink-0 text-[var(--ink-muted)]" />
              <input
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search kurtis, kids wear, night suits, colours..."
                autoFocus
                className="w-full bg-transparent text-sm text-[var(--ink-primary)] placeholder:text-[var(--ink-muted)] focus:outline-none"
              />
              <button
                type="submit"
                className="shrink-0 rounded-full bg-[var(--accent-espresso)] px-4 py-1.5 text-xs font-medium text-white transition hover:bg-[var(--accent-brown)]"
              >
                Search
              </button>
              <button
                type="button"
                onClick={() => setSearchOpen(false)}
                className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-[var(--ink-muted)] hover:bg-[var(--bg-beige)]"
                aria-label="Close search"
              >
                <X className="h-4 w-4" />
              </button>
            </form>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Mobile Drawer Menu */}
      <AnimatePresence>
        {menuOpen && (
          <div className="fixed inset-0 z-50 lg:hidden">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setMenuOpen(false)}
              className="fixed inset-0 bg-[#231b17]/40 backdrop-blur-xs"
            />
            <motion.aside
              initial={{ x: "-100%" }}
              animate={{ x: 0 }}
              exit={{ x: "-100%" }}
              transition={{ type: "spring", damping: 28, stiffness: 280 }}
              className="fixed inset-y-0 left-0 flex w-[84%] max-w-xs flex-col bg-[var(--bg-cream)] shadow-2xl"
              aria-label="Mobile navigation"
            >
              <div className="flex items-center justify-between border-b border-[var(--border-sand)] px-5 py-4">
                <BrandLogo />
                <button
                  type="button"
                  onClick={() => setMenuOpen(false)}
                  className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-[var(--border-sand)] bg-[var(--bg-white)] text-[var(--ink-primary)]"
                  aria-label="Close menu"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <div className="flex-1 overflow-y-auto px-5 py-5 space-y-6">
                <div className="space-y-1">
                  <Link
                    href="/"
                    onClick={() => setMenuOpen(false)}
                    className="block rounded-xl px-3 py-2.5 text-base font-medium text-[var(--ink-primary)] hover:bg-[var(--bg-beige)]"
                  >
                    Home
                  </Link>
                  <Link
                    href="/#categories"
                    onClick={() => setMenuOpen(false)}
                    className="block rounded-xl px-3 py-2.5 text-base font-medium text-[var(--ink-primary)] hover:bg-[var(--bg-beige)]"
                  >
                    Categories
                  </Link>
                  <Link
                    href="/category/new-arrivals"
                    onClick={() => setMenuOpen(false)}
                    className="flex items-center gap-2 rounded-xl px-3 py-2.5 text-base font-medium text-[var(--ink-primary)] hover:bg-[var(--bg-beige)]"
                  >
                    <Sparkles className="h-4 w-4 text-[var(--accent-rose)]" />
                    New Arrivals
                  </Link>
                  <Link
                    href="/products"
                    onClick={() => setMenuOpen(false)}
                    className="block rounded-xl px-3 py-2.5 text-base font-medium text-[var(--ink-primary)] hover:bg-[var(--bg-beige)]"
                  >
                    Browse All Products
                  </Link>
                  <Link
                    href="/#contact"
                    onClick={() => setMenuOpen(false)}
                    className="block rounded-xl px-3 py-2.5 text-base font-medium text-[var(--ink-primary)] hover:bg-[var(--bg-beige)]"
                  >
                    Contact Us
                  </Link>
                </div>

                {activeCategories.length > 0 && (
                  <div className="border-t border-[var(--border-sand)] pt-5">
                    <p className="px-3 pb-2 text-[11px] font-semibold uppercase tracking-[0.2em] text-[var(--ink-muted)]">
                      Collections
                    </p>
                    <div className="space-y-1">
                      {activeCategories.map((cat) => (
                        <Link
                          key={cat.id}
                          href={`/category/${cat.slug}`}
                          onClick={() => setMenuOpen(false)}
                          className="block rounded-xl px-3 py-2 text-sm text-[var(--ink-secondary)] hover:bg-[var(--bg-beige)] hover:text-[var(--ink-primary)]"
                        >
                          {cat.name}
                        </Link>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </motion.aside>
          </div>
        )}
      </AnimatePresence>
    </header>
  );
}
