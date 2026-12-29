import React from "react";
import { notFound } from "next/navigation";
import Link from "next/link";
import { getDb, listProducts } from "@/lib/db";
import { CollectionClient } from "@/components/CollectionClient";

export const dynamic = "force-dynamic";

export default async function CollectionPage({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<Record<string, string | undefined>>;
}) {
  const { slug } = await params;
  const sp = await searchParams;
  const db = getDb();

  const col = db
    .prepare("SELECT slug, name, description FROM collections WHERE slug = ?")
    .get(slug) as { slug: string; name: string; description: string } | undefined;

  if (!col) notFound();

  const page = Math.max(1, Number(sp.page || 1));
  const limit = 16;
  const result = listProducts({
    collection: slug,
    fabric: sp.fabric || undefined,
    colour: sp.colour || undefined,
    occasion: sp.occasion || undefined,
    workType: sp.workType || undefined,
    inStockOnly: sp.inStock === "true",
    maxPricePaise: sp.maxPrice ? Number(sp.maxPrice) * 100 : undefined,
    sort: sp.sort || undefined,
    limit,
    offset: (page - 1) * limit,
  });

  const isHighlight = ["bridal", "premium", "offers", "new-arrivals"].includes(col.slug);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-10 sm:py-14">
      <nav aria-label="Breadcrumb" className="text-xs text-charcoal-muted mb-4 flex gap-2">
        <Link href="/" className="hover:text-maroon">Home</Link>
        <span>/</span>
        <span className="text-charcoal">{col.name}</span>
      </nav>

      <header
        className={`relative overflow-hidden mb-8 rounded-lg ${
          isHighlight
            ? "bg-maroon-deep text-ivory border border-gold/45 p-7 sm:p-10 shadow-lg"
            : "max-w-2xl"
        }`}
      >
        {isHighlight && (
          <>
            <img
              src="/media/palace-bg.jpg"
              alt=""
              aria-hidden="true"
              className="absolute inset-0 w-full h-full object-cover object-center opacity-70"
            />
            <div
              aria-hidden="true"
              className="absolute inset-0 bg-gradient-to-r from-maroon-deep/78 via-maroon-deep/58 to-maroon-deep/45"
            />
          </>
        )}
        <div className="relative z-10">
          <p className={`text-xs uppercase tracking-[0.25em] font-semibold mb-1 ${isHighlight ? "text-gold-soft" : "text-gold"}`}>
            Collection
          </p>
          <h1 className={`font-serif text-4xl sm:text-5xl ${isHighlight ? "text-ivory" : "text-maroon"}`}>
            {col.name}
          </h1>
          <p className={`text-sm sm:text-base mt-2 leading-relaxed max-w-2xl ${isHighlight ? "text-ivory/85" : "text-charcoal-muted"}`}>
            {col.description}
          </p>
        </div>
      </header>

      <CollectionClient
        items={result.items}
        total={result.total}
        page={page}
        totalPages={Math.max(1, Math.ceil(result.total / limit))}
      />
    </div>
  );
}
