import Link from "next/link";
import { BrandLogo } from "@/components/BrandLogo";

export default function NotFoundPage() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-[var(--bg-cream)] px-4 text-center">
      <BrandLogo />
      <p className="mt-8 text-xs font-semibold uppercase tracking-[0.26em] text-[var(--accent-brown)]">
        404
      </p>
      <h1 className="mt-2 font-display text-3xl font-semibold text-[var(--ink-primary)] sm:text-4xl">
        Page Not Found
      </h1>
      <p className="mt-2 max-w-md text-sm text-[var(--ink-secondary)]">
        The piece or collection you are looking for may have been moved or is no
        longer available.
      </p>
      <Link
        href="/"
        className="mt-6 rounded-full bg-[var(--accent-espresso)] px-6 py-3 text-sm font-medium text-white transition hover:bg-[var(--accent-brown)]"
      >
        Return to Boutique
      </Link>
    </div>
  );
}
