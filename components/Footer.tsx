import { Mail, MapPin, MessageCircle } from "lucide-react";
import Link from "next/link";
import { BrandLogo } from "@/components/BrandLogo";
import { buildGeneralWhatsappUrl } from "@/lib/whatsapp";
import type { SiteSettings } from "@/types/catalogue";

interface FooterProps {
  settings: SiteSettings;
  whatsappNumber: string;
}

export function Footer({ settings, whatsappNumber }: FooterProps) {
  const waUrl = buildGeneralWhatsappUrl(whatsappNumber);
  const year = new Date().getFullYear();

  return (
    <footer
      id="contact"
      className="border-t border-[var(--border-sand)] bg-[var(--bg-beige)]/70 pt-14 pb-24 sm:pb-14"
    >
      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        <div className="grid gap-10 md:grid-cols-3">
          <div className="space-y-4">
            <BrandLogo />
            <p className="text-sm leading-relaxed text-[var(--ink-secondary)] max-w-sm">
              {settings.aboutText}
            </p>
          </div>

          <div className="space-y-3">
            <h3 className="font-display text-lg font-semibold text-[var(--ink-primary)]">
              Explore
            </h3>
            <ul className="space-y-2 text-sm text-[var(--ink-secondary)]">
              <li>
                <Link href="/" className="hover:text-[var(--ink-primary)]">
                  Home
                </Link>
              </li>
              <li>
                <Link href="/#categories" className="hover:text-[var(--ink-primary)]">
                  Shop Categories
                </Link>
              </li>
              <li>
                <Link
                  href="/category/new-arrivals"
                  className="hover:text-[var(--ink-primary)]"
                >
                  New Arrivals
                </Link>
              </li>
              <li>
                <Link href="/products" className="hover:text-[var(--ink-primary)]">
                  All Products
                </Link>
              </li>
            </ul>
          </div>

          <div className="space-y-4">
            <h3 className="font-display text-lg font-semibold text-[var(--ink-primary)]">
              Contact Us
            </h3>
            <div className="space-y-2.5 text-sm text-[var(--ink-secondary)]">
              {settings.contactAddress && (
                <p className="flex items-start gap-2.5">
                  <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-[var(--accent-brown)]" />
                  <span>{settings.contactAddress}</span>
                </p>
              )}
              {settings.contactEmail && (
                <p className="flex items-center gap-2.5">
                  <Mail className="h-4 w-4 shrink-0 text-[var(--accent-brown)]" />
                  <a
                    href={`mailto:${settings.contactEmail}`}
                    className="hover:text-[var(--ink-primary)]"
                  >
                    {settings.contactEmail}
                  </a>
                </p>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-3 pt-1">
              <a
                href={waUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 rounded-full bg-[#25D366] px-4 py-2.5 text-xs font-semibold text-white shadow-sm transition hover:brightness-95"
              >
                <MessageCircle className="h-4 w-4" />
                Chat on WhatsApp
              </a>

              {settings.instagramUrl && (
                <a
                  href={settings.instagramUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="rounded-full border border-[var(--border-strong)] bg-[var(--bg-white)] px-4 py-2 text-xs font-medium text-[var(--ink-primary)] transition hover:bg-[var(--bg-blush-soft)]"
                >
                  Instagram
                </a>
              )}

              {settings.facebookUrl && (
                <a
                  href={settings.facebookUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="rounded-full border border-[var(--border-strong)] bg-[var(--bg-white)] px-4 py-2 text-xs font-medium text-[var(--ink-primary)] transition hover:bg-[var(--bg-blush-soft)]"
                >
                  Facebook
                </a>
              )}
            </div>
          </div>
        </div>

        <div className="mt-10 flex flex-col items-center justify-between gap-2 border-t border-[var(--border-sand)] pt-6 text-xs text-[var(--ink-muted)] sm:flex-row">
          <p>
            &copy; {year} {settings.brandName}. All rights reserved.
          </p>
          <p>Curated Boutique Catalogue &bull; Direct WhatsApp Styling Concierge</p>
        </div>
      </div>
    </footer>
  );
}
