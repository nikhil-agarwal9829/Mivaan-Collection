import { revalidatePath, revalidateTag, unstable_cache } from "next/cache";
import {
  deleteRepoFileIfExists,
  isGitHubConfigured,
  readJsonFile,
  updateJsonFile,
} from "@/lib/github";
import {
  categoriesFileSchema,
  productsFileSchema,
  siteSettingsSchema,
} from "@/lib/validation";
import type {
  CategoriesFile,
  Category,
  DashboardStats,
  Product,
  ProductsFile,
  PublicConfig,
  SiteSettings,
} from "@/types/catalogue";

export const PRODUCTS_PATH = "data/products.json";
export const CATEGORIES_PATH = "data/categories.json";
export const SETTINGS_PATH = "data/settings.json";

export const DEFAULT_SETTINGS: SiteSettings = {
  brandName: "Mivaan Collection",
  heroTitle: "Style That Speaks. Fashion That Feels.",
  heroSubtitle: "Explore beautiful collections for every occasion.",
  heroImage: "/images/banners/hero-banner.jpg",
  aboutText:
    "Mivaan Collection curates effortless everyday elegance — from breathable cotton kurtis and matching co-ord sets to joyful kids wear and soft lounge-ready night suits.",
  contactAddress: "Boutique Studio, Jaipur & Pan-India Dispatch",
  contactEmail: "hello@mivaancollection.com",
  instagramUrl: "",
  facebookUrl: "",
  updatedAt: "2026-12-19T10:00:00Z",
};

export function getPublicConfig(): PublicConfig {
  const rawSiteUrl =
    process.env.NEXT_PUBLIC_SITE_URL?.trim() ||
    (process.env.VERCEL_URL ? `https://${process.env.VERCEL_URL}` : "") ||
    "http://localhost:3000";
  const normalizedUrl = /^https?:\/\//i.test(rawSiteUrl)
    ? rawSiteUrl
    : `https://${rawSiteUrl}`;

  return {
    whatsappNumber: (process.env.WHATSAPP_NUMBER || "").replace(/\D/g, ""),
    siteUrl: normalizedUrl.replace(/\/+$/, ""),
  };
}

async function fetchProductsDirect(allowLocalSeedFallback: boolean): Promise<Product[]> {
  try {
    const { data } = await readJsonFile<ProductsFile>(PRODUCTS_PATH, productsFileSchema, {
      allowLocalSeedFallback,
    });
    return data.products;
  } catch (err) {
    if (allowLocalSeedFallback && !isGitHubConfigured()) {
      return [];
    }
    throw err;
  }
}

async function fetchCategoriesDirect(allowLocalSeedFallback: boolean): Promise<Category[]> {
  try {
    const { data } = await readJsonFile<CategoriesFile>(
      CATEGORIES_PATH,
      categoriesFileSchema,
      { allowLocalSeedFallback }
    );
    return data.categories;
  } catch (err) {
    if (allowLocalSeedFallback && !isGitHubConfigured()) {
      return [];
    }
    throw err;
  }
}

async function fetchSettingsDirect(allowLocalSeedFallback: boolean): Promise<SiteSettings> {
  try {
    const { data } = await readJsonFile<SiteSettings>(SETTINGS_PATH, siteSettingsSchema, {
      allowLocalSeedFallback,
    });
    return data;
  } catch {
    return DEFAULT_SETTINGS;
  }
}

// Cached storefront queries (60s TTL + instant tag revalidation on admin edits)
export const getCachedProducts = unstable_cache(
  async () => fetchProductsDirect(true),
  ["mivaan-products"],
  { revalidate: 60, tags: ["catalogue", "products"] }
);

export const getCachedCategories = unstable_cache(
  async () => fetchCategoriesDirect(true),
  ["mivaan-categories"],
  { revalidate: 60, tags: ["catalogue", "categories"] }
);

export const getCachedSettings = unstable_cache(
  async () => fetchSettingsDirect(true),
  ["mivaan-settings"],
  { revalidate: 60, tags: ["catalogue", "settings"] }
);

// Uncached fresh reads for admin operations
export async function getFreshCatalogue() {
  const [products, categories, settings] = await Promise.all([
    fetchProductsDirect(true),
    fetchCategoriesDirect(true),
    fetchSettingsDirect(true),
  ]);
  return { products, categories, settings };
}

export async function getDashboardStats(): Promise<DashboardStats> {
  const { products, categories } = await getFreshCatalogue();
  const recentProducts = [...products]
    .sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt))
    .slice(0, 6);

  return {
    totalProducts: products.length,
    totalCategories: categories.length,
    activeCategories: categories.filter((c) => c.isActive).length,
    availableProducts: products.filter((p) => p.availability === "available").length,
    outOfStockProducts: products.filter((p) => p.availability === "out_of_stock").length,
    featuredProducts: products.filter((p) => p.isFeatured).length,
    recentProducts,
  };
}

export function revalidateCatalogue() {
  revalidateTag("catalogue");
  revalidateTag("products");
  revalidateTag("categories");
  revalidateTag("settings");
  revalidatePath("/");
  revalidatePath("/products");
  revalidatePath("/category/[slug]", "page");
  revalidatePath("/product/[slug]", "page");
  revalidatePath("/sitemap.xml");
}

export function toRepoImagePath(publicUrlPath: string): string | null {
  const trimmed = publicUrlPath.trim();
  if (!trimmed.startsWith("/images/") || trimmed.includes("..")) {
    return null;
  }
  return `public${trimmed}`;
}

export async function cleanupUnusedImages(candidatePublicPaths: string[]): Promise<string[]> {
  if (!isGitHubConfigured() || candidatePublicPaths.length === 0) return [];

  const uniqueCandidates = Array.from(new Set(candidatePublicPaths));
  const [products, categories, settings] = await Promise.all([
    fetchProductsDirect(false),
    fetchCategoriesDirect(false),
    fetchSettingsDirect(false),
  ]);

  const referenced = new Set<string>();
  for (const p of products) {
    referenced.add(p.mainImage);
    for (const img of p.images) referenced.add(img);
  }
  for (const c of categories) {
    referenced.add(c.image);
  }
  referenced.add(settings.heroImage);

  const deleted: string[] = [];
  for (const publicPath of uniqueCandidates) {
    if (referenced.has(publicPath)) continue;
    const repoPath = toRepoImagePath(publicPath);
    if (!repoPath) continue;
    try {
      const removed = await deleteRepoFileIfExists(
        repoPath,
        `chore(media): remove unused image ${publicPath}`
      );
      if (removed) deleted.push(publicPath);
    } catch {
      // Best-effort cleanup so primary record deletion still succeeds
    }
  }
  return deleted;
}

export async function saveSettingsToGitHub(nextSettings: SiteSettings) {
  return updateJsonFile<SiteSettings, SiteSettings>(
    SETTINGS_PATH,
    siteSettingsSchema,
    () => ({ nextData: nextSettings, result: nextSettings }),
    "chore(settings): update boutique settings",
    { defaultIfMissing: DEFAULT_SETTINGS }
  );
}
