import React from "react";
import Link from "next/link";
import { listProducts } from "@/lib/db";
import { ProductGrid } from "@/components/ProductGrid";
import { en } from "@/lib/i18n/en";

export const dynamic = "force-dynamic";

export default async function SearchPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string }>;
}) {
  const sp = await searchParams;
  const q = (sp.q || "").trim();
  const result = listProducts({ search: q, limit: 24 });

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-12">
      <h1 className="font-serif text-4xl sm:text-5xl text-maroon mb-2">
        {q ? `Results for “${q}”` : "Search Sarees"}
      </h1>
      <p className="text-sm text-charcoal-muted mb-8">
        {result.total} {result.total === 1 ? "saree" : "sarees"} found
      </p>

      <form action="/search" method="GET" className="max-w-lg flex gap-2 mb-10">
        <input
          type="search"
          name="q"
          defaultValue={q}
          placeholder={en.common.searchPlaceholder}
          className="flex-1 min-h-[44px] rounded-md border border-gold/60 bg-white px-4 text-base text-charcoal"
        />
        <button
          type="submit"
          className="min-h-[44px] px-5 rounded-md bg-maroon text-ivory font-medium"
        >
          Search
        </button>
      </form>

      {result.items.length === 0 ? (
        <div className="rounded-lg border border-dashed temple-border bg-ivory-soft/50 p-12 text-center">
          <h2 className="font-serif text-3xl text-maroon">{en.states.noSearchTitle}</h2>
          <p className="text-sm sm:text-base text-charcoal-muted mt-2 max-w-md mx-auto">
            {en.states.noSearchBody}
          </p>
          <div className="mt-6 flex flex-wrap justify-center gap-3">
            <Link href="/collections/new-arrivals" className="min-h-[44px] inline-flex items-center px-5 rounded-md bg-maroon text-ivory text-sm font-medium">
              New Arrivals
            </Link>
            <Link href="/collections/premium" className="min-h-[44px] inline-flex items-center px-5 rounded-md border border-gold/60 text-maroon text-sm font-medium">
              Premium Edit
            </Link>
            <Link href="/collections/bridal" className="min-h-[44px] inline-flex items-center px-5 rounded-md border border-gold/60 text-maroon text-sm font-medium">
              Bridal Edit
            </Link>
            <Link href="/collections/under-7000" className="min-h-[44px] inline-flex items-center px-5 rounded-md border border-gold/60 text-maroon text-sm font-medium">
              Under ₹7,000
            </Link>
          </div>
        </div>
      ) : (
        <ProductGrid products={result.items} />
      )}
    </div>
  );
}
