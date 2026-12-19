import type { Metadata } from "next";
import { Cormorant_Garamond, Plus_Jakarta_Sans } from "next/font/google";
import { MotionProvider } from "@/components/MotionProvider";
import { getPublicConfig } from "@/lib/catalogue";
import "./globals.css";

const cormorant = Cormorant_Garamond({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-display",
  display: "swap",
});

const jakarta = Plus_Jakarta_Sans({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-sans",
  display: "swap",
});

const { siteUrl } = getPublicConfig();

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: {
    default: "Mivaan Collection | Curated Fashion & Everyday Elegance",
    template: "%s | Mivaan Collection",
  },
  description:
    "Explore Mivaan Collection — curated women's wear, kurtis, co-ord sets, night suits, casual wear, and kids clothing. Browse our mobile lookbook and enquire directly on WhatsApp.",
  openGraph: {
    type: "website",
    siteName: "Mivaan Collection",
    title: "Mivaan Collection | Curated Fashion & Everyday Elegance",
    description:
      "Style That Speaks. Fashion That Feels. Explore curated collections for every occasion.",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={`${cormorant.variable} ${jakarta.variable}`}>
      <body className="min-h-screen antialiased selection:bg-[var(--bg-blush)] selection:text-[var(--accent-espresso)]">
        <MotionProvider>{children}</MotionProvider>
      </body>
    </html>
  );
}
