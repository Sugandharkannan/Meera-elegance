"use client";

import React from "react";
import Link from "next/link";
import { Minus, Plus, ShoppingBag, Trash2, ArrowRight, Sparkles } from "lucide-react";
import { formatINR } from "@/lib/money";
import { en } from "@/lib/i18n/en";
import { useStore } from "@/components/StoreProvider";

export default function CartPage() {
  const { quote, loadingCart, updateCartItem, removeCartItem } = useStore();

  if (loadingCart) {
    return (
      <div className="max-w-5xl mx-auto px-4 sm:px-6 py-16 animate-pulse space-y-4">
        <div className="h-10 bg-ivory-soft rounded w-48" />
        <div className="h-32 bg-ivory-soft rounded" />
        <div className="h-32 bg-ivory-soft rounded" />
      </div>
    );
  }

  const items = quote?.items || [];

  if (items.length === 0) {
    return (
      <div className="max-w-3xl mx-auto px-4 sm:px-6 py-24 text-center">
        <ShoppingBag className="w-12 h-12 text-gold mx-auto mb-4" />
        <h1 className="font-serif text-4xl sm:text-5xl text-maroon">
          {en.states.emptyCartTitle}
        </h1>
        <p className="text-base text-charcoal-muted mt-3 max-w-md mx-auto">
          {en.states.emptyCartBody}
        </p>
        <Link
          href="/collections/all"
          className="mt-8 min-h-[48px] inline-flex items-center gap-2 px-7 rounded-md bg-maroon text-ivory font-medium hover:bg-maroon-deep transition-colors"
        >
          <span>Explore sarees</span>
          <ArrowRight className="w-4 h-4" />
        </Link>
      </div>
    );
  }

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-10 sm:py-14">
      <p className="text-xs uppercase tracking-[0.25em] text-gold font-medium mb-1">
        Your Selection
      </p>
      <h1 className="font-serif text-4xl sm:text-5xl text-maroon mb-6">Shopping Bag</h1>

      {/* Tiered Offer Progress Message */}
      {quote?.offerProgressMessage && (
        <div className="mb-8 rounded-md border border-leaf/35 bg-leaf/10 px-4 py-3 flex items-center gap-2.5 text-sm text-leaf font-medium">
          <Sparkles className="w-4 h-4 shrink-0" />
          <span>{quote.offerProgressMessage}</span>
        </div>
      )}

      {/* Stock Issue Warning */}
      {quote?.hasStockIssue && (
        <div className="mb-6 rounded-md border border-maroon/40 bg-maroon/10 px-4 py-3 text-sm text-maroon space-y-1">
          {quote.stockIssues.map((issue) => (
            <p key={issue}>{issue}</p>
          ))}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* Line items */}
        <div className="lg:col-span-7 divide-y divide-gold/30 border-y temple-border">
          {items.map((item) => (
            <div key={item.id} className="py-5 flex gap-4 sm:gap-5">
              <Link
                href={`/products/${item.slug}`}
                className="w-24 sm:w-28 aspect-[4/5] rounded-md overflow-hidden border temple-border bg-ivory-soft shrink-0"
              >
                <img
                  src={item.imageUrl}
                  alt={item.name}
                  className="w-full h-full object-cover object-top"
                />
              </Link>
              <div className="flex-1 min-w-0 flex flex-col justify-between">
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <Link
                      href={`/products/${item.slug}`}
                      className="font-serif text-xl sm:text-2xl text-charcoal hover:text-maroon leading-snug"
                    >
                      {item.name}
                    </Link>
                    <button
                      type="button"
                      onClick={() => removeCartItem(item.id)}
                      aria-label={`Remove ${item.name}`}
                      className="tap-target flex items-center justify-center text-charcoal-muted hover:text-maroon"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                  <p className="text-xs text-charcoal-muted mt-0.5">
                    {item.fabric} · {item.colour} · SKU {item.sku}
                  </p>
                  <p className="text-xs text-charcoal-muted mt-0.5">
                    Dispatch: {item.dispatchEstimate}
                  </p>
                  {(item.addons.fallAndPico || item.addons.blouseStitching || item.addons.dyeing) && (
                    <div className="mt-2 flex flex-wrap gap-1.5 text-[11px]">
                      {item.addons.fallAndPico && (
                        <span className="px-2 py-0.5 rounded bg-ivory-soft border temple-border">
                          Fall &amp; Pico
                        </span>
                      )}
                      {item.addons.blouseStitching && (
                        <span className="px-2 py-0.5 rounded bg-ivory-soft border temple-border">
                          Blouse stitching
                        </span>
                      )}
                      {item.addons.dyeing && (
                        <span className="px-2 py-0.5 rounded bg-ivory-soft border temple-border">
                          Dyeing {item.addons.dyeingColour ? `(${item.addons.dyeingColour})` : ""}
                        </span>
                      )}
                    </div>
                  )}
                </div>

                <div className="mt-4 flex items-center justify-between gap-3">
                  <div className="inline-flex items-center border temple-border rounded-md bg-white">
                    <button
                      type="button"
                      aria-label="Decrease quantity"
                      onClick={() => updateCartItem(item.id, item.qty - 1)}
                      className="w-10 h-10 flex items-center justify-center text-charcoal hover:text-maroon"
                    >
                      <Minus className="w-3.5 h-3.5" />
                    </button>
                    <span className="w-8 text-center text-sm font-medium">{item.qty}</span>
                    <button
                      type="button"
                      aria-label="Increase quantity"
                      onClick={() => updateCartItem(item.id, item.qty + 1)}
                      disabled={item.qty >= item.availableQty && !item.madeToOrder}
                      className="w-10 h-10 flex items-center justify-center text-charcoal hover:text-maroon disabled:opacity-40"
                    >
                      <Plus className="w-3.5 h-3.5" />
                    </button>
                  </div>
                  <span className="font-medium text-base sm:text-lg text-charcoal">
                    {formatINR(item.lineTotalPaise)}
                  </span>
                </div>
              </div>
            </div>
          ))}
        </div>

        {/* Summary */}
        <div className="lg:col-span-5">
          <div className="rounded-lg border temple-border bg-ivory-soft p-6 space-y-4 sticky top-28">
            <h2 className="font-serif text-2xl sm:text-3xl text-maroon">Order Summary</h2>
            <dl className="space-y-2.5 text-sm">
              <div className="flex justify-between">
                <dt className="text-charcoal-muted">Sarees subtotal ({quote?.totalSareeQty})</dt>
                <dd className="font-medium">{formatINR(quote?.subtotalPaise || 0)}</dd>
              </div>
              {(quote?.addonsTotalPaise || 0) > 0 && (
                <div className="flex justify-between">
                  <dt className="text-charcoal-muted">Finishing services</dt>
                  <dd className="font-medium">{formatINR(quote?.addonsTotalPaise || 0)}</dd>
                </div>
              )}
              {(quote?.tierDiscountPaise || 0) > 0 && (
                <div className="flex justify-between text-leaf">
                  <dt>{quote?.tierOfferLabel}</dt>
                  <dd className="font-medium">−{formatINR(quote?.tierDiscountPaise || 0)}</dd>
                </div>
              )}
              <div className="flex justify-between">
                <dt className="text-charcoal-muted">Shipping (India default)</dt>
                <dd className="font-medium text-leaf">{quote?.shippingPaise === 0 ? "Free" : formatINR(quote?.shippingPaise || 0)}</dd>
              </div>
              <div className="flex justify-between text-xs text-charcoal-muted pt-1">
                <dt>Estimated GST included ({quote?.gstRatePercent}%)</dt>
                <dd>{formatINR(quote?.totalTaxPaise || 0)}</dd>
              </div>
              <div className="pt-3 border-t temple-border flex justify-between text-lg font-semibold text-charcoal">
                <dt>Total</dt>
                <dd>{formatINR(quote?.grandTotalPaise || 0)}</dd>
              </div>
            </dl>

            <p className="text-xs text-charcoal-muted">
              Final prices, coupons, tax and international shipping are recalculated securely on our server at checkout.
            </p>

            <Link
              href="/checkout"
              className="w-full min-h-[50px] rounded-md bg-maroon text-ivory font-medium text-base inline-flex items-center justify-center gap-2 hover:bg-maroon-deep transition-colors"
            >
              <span>Proceed to Checkout</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
            <Link
              href="/collections/all"
              className="block text-center text-sm text-maroon hover:underline"
            >
              Continue browsing sarees
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
