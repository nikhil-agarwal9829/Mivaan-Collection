import Link from "next/link";

interface BrandLogoProps {
  compact?: boolean;
  href?: string;
}

export function BrandLogo({ compact = false, href = "/" }: BrandLogoProps) {
  return (
    <Link
      href={href}
      className="inline-flex items-center gap-2.5 group focus:outline-none"
      aria-label="Mivaan Collection Home"
    >
      <span className="relative flex h-9 w-9 shrink-0 items-center justify-center rounded-t-full rounded-b-lg border border-[var(--border-strong)] bg-[var(--bg-beige)] transition-colors group-hover:bg-[var(--bg-blush-soft)]">
        <svg
          width="20"
          height="20"
          viewBox="0 0 24 24"
          fill="none"
          aria-hidden="true"
          className="text-[var(--accent-espresso)]"
        >
          <path
            d="M4 19V9.5C4 5.91015 6.91015 3 10.5 3H13.5C17.0899 3 20 5.91015 20 9.5V19"
            stroke="currentColor"
            strokeWidth="1.4"
            strokeLinecap="round"
          />
          <path
            d="M7.5 17.5V10.5L12 15L16.5 10.5V17.5"
            stroke="currentColor"
            strokeWidth="1.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      </span>
      <span className="flex flex-col leading-none">
        <span className="font-display text-xl sm:text-2xl font-semibold tracking-[0.04em] text-[var(--ink-primary)]">
          Mivaan
        </span>
        {!compact && (
          <span className="text-[9px] font-medium uppercase tracking-[0.34em] text-[var(--ink-secondary)] mt-0.5">
            Collection
          </span>
        )}
      </span>
    </Link>
  );
}
