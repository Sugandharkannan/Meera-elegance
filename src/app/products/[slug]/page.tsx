import React from "react";
import { notFound } from "next/navigation";
import { getProductBySlug, getProductReviews, getStoreSettings, listProducts } from "@/lib/db";
import { effectivePricePaise } from "@/lib/money";
import { ProductDetailClient } from "@/components/ProductDetailClient";

export const dynamic = "force-dynamic";

export default async function ProductPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const product = getProductBySlug(slug);
  if (!product || !product.published) notFound();

  const reviews = getProductReviews(product.id);
  const settings = getStoreSettings();
  const sameFabric = listProducts({ fabric: product.fabric, limit: 6 }).items.filter(
    (p) => p.id !== product.id
  );
  const fallback =
    sameFabric.length < 4
      ? listProducts({ limit: 8 }).items.filter(
          (p) => p.id !== product.id && !sameFabric.some((x) => x.id === p.id)
        )
      : [];
  const related = [...sameFabric, ...fallback].slice(0, 4);

  // SEO Product JSON-LD structured data
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "Product",
    name: product.name,
    sku: product.sku,
    description: product.description,
    image: product.images.map((i) => i.url),
    offers: {
      "@type": "Offer",
      priceCurrency: "INR",
      price: (effectivePricePaise(product.pricePaise, product.salePricePaise) / 100).toFixed(2),
      availability:
        product.availableQty > 0 || product.madeToOrder
          ? "https://schema.org/InStock"
          : "https://schema.org/OutOfStock",
    },
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      <ProductDetailClient
        product={product}
        reviews={reviews}
        related={related}
        settings={settings}
      />
    </>
  );
}
