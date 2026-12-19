import type { MetadataRoute } from "next";
import {
  getCachedCategories,
  getCachedProducts,
  getPublicConfig,
} from "@/lib/catalogue";

export const revalidate = 300;

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const { siteUrl } = getPublicConfig();
  const [categories, products] = await Promise.all([
    getCachedCategories(),
    getCachedProducts(),
  ]);

  const activeCategories = categories.filter((c) => c.isActive);
  const activeIds = new Set(activeCategories.map((c) => c.id));

  const routes: MetadataRoute.Sitemap = [
    {
      url: siteUrl,
      lastModified: new Date(),
      changeFrequency: "daily",
      priority: 1,
    },
    {
      url: `${siteUrl}/products`,
      lastModified: new Date(),
      changeFrequency: "daily",
      priority: 0.9,
    },
    ...activeCategories.map((c) => ({
      url: `${siteUrl}/category/${c.slug}`,
      lastModified: new Date(c.createdAt),
      changeFrequency: "weekly" as const,
      priority: 0.8,
    })),
    ...products
      .filter((p) => activeIds.has(p.categoryId))
      .map((p) => ({
        url: `${siteUrl}/product/${p.slug}`,
        lastModified: new Date(p.updatedAt || p.createdAt),
        changeFrequency: "weekly" as const,
        priority: 0.7,
      })),
  ];

  return routes;
}
