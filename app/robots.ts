import type { MetadataRoute } from "next";
import { getPublicConfig } from "@/lib/catalogue";

export default function robots(): MetadataRoute.Robots {
  const { siteUrl } = getPublicConfig();
  return {
    rules: [
      {
        userAgent: "*",
        allow: "/",
        disallow: ["/mivaan-control", "/api/admin"],
      },
    ],
    sitemap: `${siteUrl}/sitemap.xml`,
  };
}
