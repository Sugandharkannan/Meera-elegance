"use client";

import React, { useMemo } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import { SlidersHorizontal, X } from "lucide-react";
import type { Product } from "@/lib/types";
import { ProductGrid } from "./ProductGrid";

const FABRICS = [
  "Tissue",
  "Satin Katan",
  "Satin Silk",
  "Paper Silk",
  "Organza",
  "Kora",
  "Mashru Katan",
  "Mashru Crepe",
  "Crepe Silk",
  "Dupion",
  "Gota Patti",
];

const COLOURS = ["Maroon", "Crimson Red", "Midnight Navy", "Wine", "Indigo"];

export function CollectionClient({
  items,
  total,
  page,
  totalPages,
}: {
  items: Product[];
  total: number;
  page: number;
  totalPages: number;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const sp = useSearchParams();

  const current = useMemo(
    () => ({
      fabric: sp.get("fabric") || "",
      colour: sp.get("colour") || "",
      maxPrice: sp.get("maxPrice") || "",
      inStock: sp.get("inStock") === "true",
      sort: sp.get("sort") || "featured",
    }),
    [sp]
  );

  const updateParam = (key: string, value: string | null) => {
    const next = new URLSearchParams(sp.toString());
    if (!value) next.delete(key);
    else next.set(key, value);
    if (key !== "page") next.delete("page");
    router.push(`${pathname}?${next.toString()}`);
  };

  const hasFilters =
    Boolean(current.fabric || current.colour || current.maxPrice || current.inStock);

  const clearAll = () => router.push(pathname);

  return (
    <div>
      {/* Filter & Sort Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 py-4 border-y temple-border mb-8">
        <div className="flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center gap-1.5 text-sm font-medium text-maroon mr-1">
            <SlidersHorizontal className="w-4 h-4" />
            <span>Filter</span>
          </span>

          <select
            aria-label="Filter by fabric"
            value={current.fabric}
            onChange={(e) => updateParam("fabric", e.target.value || null)}
            className="min-h-[40px] rounded-md border temple-border bg-white px-3 text-sm text-charcoal"
          >
            <option value="">All fabrics</option>
            {FABRICS.map((f) => (
              <option key={f} value={f}>{f}</option>
            ))}
          </select>

          <select
            aria-label="Filter by colour"
            value={current.colour}
            onChange={(e) => updateParam("colour", e.target.value || null)}
            className="min-h-[40px] rounded-md border temple-border bg-white px-3 text-sm text-charcoal"
          >
            <option value="">All colours</option>
            {COLOURS.map((c) => (
              <option key={c} value={c}>{c}</option>
            ))}
          </select>

          <select
            aria-label="Filter by maximum price"
            value={current.maxPrice}
            onChange={(e) => updateParam("maxPrice", e.target.value || null)}
            className="min-h-[40px] rounded-md border temple-border bg-white px-3 text-sm text-charcoal"
          >
            <option value="">Any price</option>
            <option value="5000">Under ₹5,000</option>
            <option value="7000">Under ₹7,000</option>
            <option value="10000">Under ₹10,000</option>
            <option value="15000">Under ₹15,000</option>
          </select>

          <label className="min-h-[40px] inline-flex items-center gap-2 rounded-md border temple-border bg-white px-3 text-sm cursor-pointer">
            <input
              type="checkbox"
              checked={current.inStock}
              onChange={(e) => updateParam("inStock", e.target.checked ? "true" : null)}
              className="accent-maroon w-4 h-4"
            />
            <span>In stock only</span>
          </label>

          {hasFilters && (
            <button
              type="button"
              onClick={clearAll}
              className="min-h-[40px] inline-flex items-center gap-1 px-3 text-sm text-maroon hover:underline"
            >
              <X className="w-3.5 h-3.5" />
              Clear
            </button>
          )}
        </div>

        <div className="flex items-center gap-3">
          <span className="text-sm text-charcoal-muted">
            {total} {total === 1 ? "saree" : "sarees"}
          </span>
          <select
            aria-label="Sort sarees"
            value={current.sort}
            onChange={(e) => updateParam("sort", e.target.value)}
            className="min-h-[40px] rounded-md border temple-border bg-white px-3 text-sm text-charcoal"
          >
            <option value="featured">Featured</option>
            <option value="newest">Newest</option>
            <option value="best_selling">Best selling</option>
            <option value="price_asc">Price: Low to High</option>
            <option value="price_desc">Price: High to Low</option>
          </select>
        </div>
      </div>

      {/* Results or Empty State */}
      {items.length === 0 ? (
        <div className="text-center py-20 px-4 rounded-lg border border-dashed temple-border bg-ivory-soft/50">
          <h2 className="font-serif text-3xl text-maroon">No sarees match these filters</h2>
          <p className="text-sm sm:text-base text-charcoal-muted mt-2">
            Try clearing a filter or exploring one of our signature edits below.
          </p>
          <div className="mt-6 flex flex-wrap justify-center gap-3">
            <button
              type="button"
              onClick={clearAll}
              className="min-h-[44px] px-5 rounded-md bg-maroon text-ivory text-sm font-medium"
            >
              Clear filters
            </button>
            <Link
              href="/collections/new-arrivals"
              className="min-h-[44px] inline-flex items-center px-5 rounded-md border border-gold/60 text-maroon text-sm font-medium"
            >
              New Arrivals
            </Link>
            <Link
              href="/collections/bridal"
              className="min-h-[44px] inline-flex items-center px-5 rounded-md border border-gold/60 text-maroon text-sm font-medium"
            >
              Bridal Edit
            </Link>
          </div>
        </div>
      ) : (
        <ProductGrid products={items} />
      )}

      {/* Pagination */}
      {totalPages > 1 && (
        <div className="mt-12 flex items-center justify-center gap-2">
          {Array.from({ length: totalPages }).map((_, idx) => {
            const p = idx + 1;
            return (
              <button
                key={p}
                type="button"
                onClick={() => updateParam("page", String(p))}
                className={`min-h-[44px] min-w-[44px] rounded-md border text-sm font-medium transition-colors ${
                  p === page
                    ? "bg-maroon text-ivory border-maroon"
                    : "border-gold/50 text-charcoal hover:border-maroon"
                }`}
              >
                {p}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
