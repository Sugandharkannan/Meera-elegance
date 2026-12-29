import type { MetadataRoute } from "next";
import { listProducts } from "@/lib/db";

export const dynamic = "force-dynamic";

export default function sitemap(): MetadataRoute.Sitemap {
  const base = process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000";
  const products = listProducts({ limit: 100 }).items;

  return [
    { url: `${base}/`, changeFrequency: "daily", priority: 1 },
    { url: `${base}/collections/all`, changeFrequency: "daily", priority: 0.9 },
    { url: `${base}/collections/new-arrivals`, changeFrequency: "daily", priority: 0.9 },
    { url: `${base}/collections/bridal`, changeFrequency: "weekly", priority: 0.8 },
    ...products.map((p) => ({
      url: `${base}/products/${p.slug}`,
      changeFrequency: "weekly" as const,
      priority: 0.7,
    })),
  ];
}
