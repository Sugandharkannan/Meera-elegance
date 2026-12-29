"use client";

import React, { useState } from "react";
import Link from "next/link";
import { Heart, ShoppingBag } from "lucide-react";
import type { Product } from "@/lib/types";
import { formatINR } from "@/lib/money";
import { useStore } from "./StoreProvider";

export function ProductCard({ product }: { product: Product }) {
  const { wishlistIds, toggleWishlist, addToCart } = useStore();
  const [adding, setAdding] = useState(false);

  const isSaved = wishlistIds.includes(product.id);
  const soldOut = product.availableQty <= 0 && !product.madeToOrder;
  const primaryImg = product.images[0]?.url || "/media/saree-maroon.jpg";
  const secondaryImg = product.images[1]?.url || null;
  const onSale = product.salePricePaise !== null && product.salePricePaise < product.pricePaise;

  const handleQuickAdd = async (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (soldOut || adding) return;
    setAdding(true);
    await addToCart(product.id, 1);
    setAdding(false);
  };

  const handleWishlist = async (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    await toggleWishlist(product.id);
  };

  return (
    <article className="group flex flex-col">
      <Link
        href={`/products/${product.slug}`}
        className="relative aspect-[4/5] w-full overflow-hidden rounded-md bg-ivory-soft border temple-border block"
      >
        <img
          src={primaryImg}
          alt={product.name}
          loading="lazy"
          className={`w-full h-full object-cover object-top transition-all duration-500 ${
            secondaryImg ? "group-hover:opacity-0" : "group-hover:scale-[1.03]"
          }`}
        />
        {secondaryImg && (
          <img
            src={secondaryImg}
            alt={`${product.name} alternate view`}
            loading="lazy"
            className="absolute inset-0 w-full h-full object-cover object-top opacity-0 group-hover:opacity-100 group-hover:scale-[1.03] transition-all duration-500"
          />
        )}

        {/* Top Badges */}
        <div className="absolute top-2.5 left-2.5 flex flex-col gap-1.5 z-10">
          {soldOut ? (
            <span className="px-2.5 py-1 rounded-sm bg-charcoal/85 text-ivory text-[11px] font-medium tracking-wide">
              Sold out
            </span>
          ) : product.badge ? (
            <span className="px-2.5 py-1 rounded-sm bg-ivory/95 text-maroon text-[11px] font-medium tracking-wide border border-gold/40">
              {product.badge}
            </span>
          ) : null}
          {onSale && !soldOut && (
            <span className="px-2 py-0.5 rounded-sm bg-maroon text-ivory text-[10px] font-medium tracking-wide w-fit">
              Save {Math.round(((product.pricePaise - (product.salePricePaise || 0)) / product.pricePaise) * 100)}%
            </span>
          )}
        </div>

        {/* Wishlist Heart */}
        <button
          type="button"
          onClick={handleWishlist}
          aria-label={isSaved ? `Remove ${product.name} from wishlist` : `Save ${product.name} to wishlist`}
          className={`tap-target absolute top-1.5 right-1.5 z-10 rounded-full flex items-center justify-center transition-colors ${
            isSaved
              ? "bg-maroon text-ivory"
              : "bg-ivory/90 text-charcoal hover:text-maroon border border-gold/30"
          }`}
        >
          <Heart className={`w-4 h-4 ${isSaved ? "fill-current" : ""}`} />
        </button>

        {/* Quick Add Button */}
        {!soldOut && (
          <button
            type="button"
            onClick={handleQuickAdd}
            disabled={adding}
            className="absolute bottom-2.5 left-2.5 right-2.5 z-10 min-h-[40px] rounded-md bg-ivory/95 text-maroon border border-gold/50 text-xs sm:text-sm font-medium inline-flex items-center justify-center gap-1.5 shadow-sm hover:bg-maroon hover:text-ivory transition-colors md:opacity-0 md:group-hover:opacity-100 md:focus-visible:opacity-100 disabled:opacity-60"
          >
            <ShoppingBag className="w-3.5 h-3.5" />
            <span>{adding ? "Adding…" : "Quick add"}</span>
          </button>
        )}
      </Link>

      <div className="mt-3 flex-1 flex flex-col">
        <div className="flex items-center justify-between gap-2 text-[11px] uppercase tracking-[0.14em] text-charcoal-muted">
          <span>{product.fabric}</span>
          <span
            className="w-3 h-3 rounded-full border border-charcoal/20 shrink-0"
            style={{ backgroundColor: product.colourHex }}
            title={product.colour}
          />
        </div>
        <Link
          href={`/products/${product.slug}`}
          className="font-serif text-lg sm:text-xl leading-snug text-charcoal hover:text-maroon transition-colors mt-1 line-clamp-2"
        >
          {product.name}
        </Link>
        <div className="mt-1.5 flex items-baseline gap-2">
          <span className="text-sm sm:text-base font-medium text-charcoal">
            {formatINR(onSale && product.salePricePaise ? product.salePricePaise : product.pricePaise)}
          </span>
          {onSale && (
            <span className="text-xs sm:text-sm text-charcoal-muted line-through">
              {formatINR(product.pricePaise)}
            </span>
          )}
        </div>
      </div>
    </article>
  );
}
