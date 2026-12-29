"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { Heart } from "lucide-react";
import type { Product } from "@/lib/types";
import { ProductGrid } from "@/components/ProductGrid";
import { useStore } from "@/components/StoreProvider";

export default function WishlistPage() {
  const { wishlistIds } = useStore();
  const [items, setItems] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch("/api/v1/wishlist", { cache: "no-store" })
      .then((r) => r.json())
      .then((d: { items?: Product[] }) => setItems(d.items || []))
      .finally(() => setLoading(false));
  }, [wishlistIds]);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-12">
      <p className="text-xs uppercase tracking-[0.25em] text-gold font-medium mb-1">Saved</p>
      <h1 className="font-serif text-4xl sm:text-5xl text-maroon mb-8">Your Wishlist</h1>

      {loading ? (
        <ProductGrid products={[]} loading />
      ) : items.length === 0 ? (
        <div className="text-center py-20 px-4 rounded-lg border border-dashed temple-border bg-ivory-soft/50">
          <Heart className="w-10 h-10 text-gold mx-auto mb-3" />
          <h2 className="font-serif text-3xl text-maroon">No saved sarees yet</h2>
          <p className="text-sm text-charcoal-muted mt-2">
            Tap the heart on any drape to keep it close for later.
          </p>
          <Link
            href="/collections/all"
            className="mt-6 min-h-[44px] inline-flex items-center px-6 rounded-md bg-maroon text-ivory text-sm font-medium"
          >
            Browse collection
          </Link>
        </div>
      ) : (
        <ProductGrid products={items} />
      )}
    </div>
  );
}
