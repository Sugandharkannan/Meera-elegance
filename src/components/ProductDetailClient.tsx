"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import {
  Check,
  Heart,
  MessageCircle,
  Share2,
  ShieldCheck,
  ShoppingBag,
  Truck,
  ZoomIn,
  Bell,
} from "lucide-react";
import { ADDON_PRICES_PAISE } from "@/lib/config";
import type { AddonSelection, Product, ReviewRecord, StoreSettings } from "@/lib/types";
import { formatDateIST, formatINR, effectivePricePaise } from "@/lib/money";
import { useStore } from "./StoreProvider";
import { ProductGrid } from "./ProductGrid";

export function ProductDetailClient({
  product,
  reviews,
  related,
  settings,
}: {
  product: Product;
  reviews: ReviewRecord[];
  related: Product[];
  settings: StoreSettings;
}) {
  const { addToCart, toggleWishlist, wishlistIds, notify, trackEvent } = useStore();
  const [selectedIdx, setSelectedIdx] = useState(0);
  const [showVideo, setShowVideo] = useState(false);
  const [zoomed, setZoomed] = useState(false);
  const [adding, setAdding] = useState(false);

  // Add-ons
  const [fallAndPico, setFallAndPico] = useState(false);
  const [blouseStitching, setBlouseStitching] = useState(false);
  const [blouseMeasurements, setBlouseMeasurements] = useState("");
  const [dyeing, setDyeing] = useState(false);
  const [dyeingColour, setDyeingColour] = useState("");

  // Pincode check
  const [pincode, setPincode] = useState("");
  const [pinResult, setPinResult] = useState<{ ok: boolean; text: string } | null>(null);

  // Sold-out notify me
  const [notifyContact, setNotifyContact] = useState("");
  const [notifySent, setNotifySent] = useState(false);

  useEffect(() => {
    trackEvent("view_item", { productId: product.id, sku: product.sku });
  }, [product.id, product.sku, trackEvent]);

  const soldOut = product.availableQty <= 0 && !product.madeToOrder;
  const isSaved = wishlistIds.includes(product.id);
  const unitPrice = effectivePricePaise(product.pricePaise, product.salePricePaise);
  const onSale = product.salePricePaise !== null && product.salePricePaise < product.pricePaise;

  const addonsExtra =
    (fallAndPico ? ADDON_PRICES_PAISE.fallAndPico : 0) +
    (blouseStitching ? ADDON_PRICES_PAISE.blouseStitching : 0) +
    (dyeing ? ADDON_PRICES_PAISE.dyeing : 0);

  const handleAdd = async () => {
    if (soldOut || adding) return;
    setAdding(true);
    const addons: AddonSelection = {
      fallAndPico: fallAndPico || undefined,
      blouseStitching: blouseStitching || undefined,
      blouseMeasurements: blouseStitching ? blouseMeasurements : undefined,
      dyeing: dyeing || undefined,
      dyeingColour: dyeing ? dyeingColour : undefined,
    };
    await addToCart(product.id, 1, addons);
    setAdding(false);
  };

  const checkPincode = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch(`/api/v1/pincode?code=${encodeURIComponent(pincode)}`);
    const data = await res.json();
    if (!res.ok) {
      setPinResult({ ok: false, text: data.message || "Enter a valid 6-digit Indian pincode." });
    } else {
      setPinResult({
        ok: true,
        text: `Deliverable to ${data.city || data.pincode} (${data.state}) · Est. ${data.eta} · Free shipping.`,
      });
    }
  };

  const handleNotifyMe = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch("/api/v1/notify", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ productId: product.id, contact: notifyContact }),
    });
    if (res.ok) {
      setNotifySent(true);
      notify("We will notify you if this weave returns.", "success");
    }
  };

  const handleShare = async () => {
    const url = typeof window !== "undefined" ? window.location.href : "";
    try {
      if (navigator.share) {
        await navigator.share({ title: product.name, url });
      } else {
        await navigator.clipboard.writeText(url);
        notify("Product link copied", "success");
      }
    } catch {
      // Cancelled
    }
  };

  const whatsappUrl = `https://wa.me/${settings.whatsappNumber}?text=${encodeURIComponent(
    `Namaste ${settings.brandName}, I would like to enquire about "${product.name}" (SKU: ${product.sku}).`
  )}`;

  const currentImage = product.images[selectedIdx]?.url || "/media/saree-maroon.jpg";

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 sm:py-12">
      <nav aria-label="Breadcrumb" className="text-xs text-charcoal-muted mb-6 flex flex-wrap gap-2">
        <Link href="/" className="hover:text-maroon">Home</Link>
        <span>/</span>
        <Link href="/collections/all" className="hover:text-maroon">Sarees</Link>
        <span>/</span>
        <span className="text-charcoal">{product.name}</span>
      </nav>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12">
        {/* LEFT: Swipe/Zoom Gallery */}
        <div className="lg:col-span-7 space-y-4">
          <div className="relative aspect-[4/5] w-full rounded-md overflow-hidden border temple-border bg-ivory-soft">
            {showVideo && product.videoUrl ? (
              <video
                src={product.videoUrl}
                controls
                autoPlay
                playsInline
                className="w-full h-full object-cover"
              />
            ) : (
              <img
                src={currentImage}
                alt={product.name}
                onClick={() => setZoomed((z) => !z)}
                className={`w-full h-full object-cover object-top cursor-zoom-in transition-transform duration-500 ${
                  zoomed ? "scale-150 cursor-zoom-out" : ""
                }`}
              />
            )}

            {!showVideo && (
              <button
                type="button"
                onClick={() => setZoomed((z) => !z)}
                aria-label="Toggle zoom"
                className="tap-target absolute bottom-3 right-3 rounded-full bg-ivory/90 border border-gold/40 flex items-center justify-center text-maroon"
              >
                <ZoomIn className="w-4 h-4" />
              </button>
            )}
          </div>

          {/* Thumbnails + Video toggle */}
          <div className="flex gap-3 overflow-x-auto pb-1">
            {product.images.map((img, i) => (
              <button
                key={img.id}
                type="button"
                onClick={() => {
                  setShowVideo(false);
                  setZoomed(false);
                  setSelectedIdx(i);
                }}
                className={`w-20 aspect-[4/5] rounded-md overflow-hidden border-2 shrink-0 ${
                  !showVideo && i === selectedIdx ? "border-maroon" : "border-transparent opacity-75"
                }`}
              >
                <img src={img.url} alt={img.alt} className="w-full h-full object-cover object-top" />
              </button>
            ))}
            {product.videoUrl && (
              <button
                type="button"
                onClick={() => setShowVideo(true)}
                className={`w-20 aspect-[4/5] rounded-md border-2 shrink-0 bg-maroon-deep text-ivory text-xs font-medium flex flex-col items-center justify-center px-1 text-center ${
                  showVideo ? "border-gold" : "border-transparent"
                }`}
              >
                <span>▶</span>
                <span>Drape Video</span>
              </button>
            )}
          </div>
        </div>

        {/* RIGHT: Sticky Details */}
        <div className="lg:col-span-5">
          <div className="lg:sticky lg:top-28 space-y-6">
            <div>
              <div className="flex items-center justify-between gap-2 text-xs uppercase tracking-[0.2em] text-gold font-medium">
                <span>{product.fabric} · {product.weave}</span>
                <span className="text-charcoal-muted">SKU: {product.sku}</span>
              </div>
              <h1 className="font-serif text-3xl sm:text-4xl lg:text-5xl text-maroon leading-tight mt-2">
                {product.name}
              </h1>
              {product.subtitle && (
                <p className="text-sm sm:text-base text-charcoal-muted mt-2">{product.subtitle}</p>
              )}

              <div className="mt-4 flex items-baseline gap-3">
                <span className="text-2xl sm:text-3xl font-medium text-charcoal">
                  {formatINR(unitPrice + addonsExtra)}
                </span>
                {onSale && (
                  <span className="text-base text-charcoal-muted line-through">
                    {formatINR(product.pricePaise)}
                  </span>
                )}
              </div>
              <p className="text-xs text-charcoal-muted mt-1">
                Inclusive of {product.taxRatePercent}% GST (HSN {product.hsnCode}) · Tiered 10%/12%/15% offer applies automatically in bag.
              </p>

              {/* Honest availability line (no fake urgency!) */}
              <div className="mt-3 text-sm">
                {soldOut ? (
                  <span className="inline-flex items-center gap-1.5 text-maroon font-medium">
                    Currently sold out
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1.5 text-leaf font-medium">
                    <Check className="w-4 h-4" />
                    {product.madeToOrder
                      ? "Available (woven to order)"
                      : `In stock (${product.availableQty} available)`}
                  </span>
                )}
              </div>
            </div>

            {/* Finishing Add-ons */}
            {!soldOut && (
              <div className="rounded-md border temple-border bg-ivory-soft/70 p-4 space-y-3">
                <p className="font-serif text-xl text-charcoal">Finishing Services (Optional)</p>

                <label className="flex items-start gap-3 cursor-pointer text-sm">
                  <input
                    type="checkbox"
                    checked={fallAndPico}
                    onChange={(e) => setFallAndPico(e.target.checked)}
                    className="accent-maroon w-4 h-4 mt-0.5"
                  />
                  <span className="flex-1">
                    <strong>Fall &amp; Pico finishing</strong>
                    <span className="block text-xs text-charcoal-muted">Hand-hemmed matching cotton fall</span>
                  </span>
                  <span className="font-medium">+{formatINR(ADDON_PRICES_PAISE.fallAndPico)}</span>
                </label>

                <label className="flex items-start gap-3 cursor-pointer text-sm">
                  <input
                    type="checkbox"
                    checked={blouseStitching}
                    onChange={(e) => setBlouseStitching(e.target.checked)}
                    className="accent-maroon w-4 h-4 mt-0.5"
                  />
                  <span className="flex-1">
                    <strong>Custom blouse stitching</strong>
                    <span className="block text-xs text-charcoal-muted">Lined, tailored to your measurements</span>
                  </span>
                  <span className="font-medium">+{formatINR(ADDON_PRICES_PAISE.blouseStitching)}</span>
                </label>
                {blouseStitching && (
                  <input
                    type="text"
                    value={blouseMeasurements}
                    onChange={(e) => setBlouseMeasurements(e.target.value)}
                    placeholder="Bust / Waist / Sleeve length / Neck style (or share on WhatsApp)"
                    className="w-full min-h-[42px] rounded-md border border-gold/50 bg-white px-3 text-sm"
                  />
                )}

                <label className="flex items-start gap-3 cursor-pointer text-sm">
                  <input
                    type="checkbox"
                    checked={dyeing}
                    onChange={(e) => setDyeing(e.target.checked)}
                    className="accent-maroon w-4 h-4 mt-0.5"
                  />
                  <span className="flex-1">
                    <strong>Custom dyeing</strong>
                    <span className="block text-xs text-charcoal-muted">Adds 3–5 extra working days</span>
                  </span>
                  <span className="font-medium">+{formatINR(ADDON_PRICES_PAISE.dyeing)}</span>
                </label>
                {dyeing && (
                  <input
                    type="text"
                    value={dyeingColour}
                    onChange={(e) => setDyeingColour(e.target.value)}
                    placeholder="Requested shade (e.g. Temple Maroon, Ivory Gold)"
                    className="w-full min-h-[42px] rounded-md border border-gold/50 bg-white px-3 text-sm"
                  />
                )}
              </div>
            )}

            {/* Primary CTA or Sold Out Notify Me */}
            {soldOut ? (
              <div className="rounded-md border temple-border bg-ivory-soft p-5 space-y-3">
                <div className="flex items-center gap-2 text-maroon font-serif text-2xl">
                  <Bell className="w-5 h-5" />
                  <span>Notify me if available</span>
                </div>
                {notifySent ? (
                  <p className="text-sm text-leaf font-medium">
                    Recorded. We will reach out if this weave or a close edition arrives.
                  </p>
                ) : (
                  <form onSubmit={handleNotifyMe} className="flex gap-2">
                    <input
                      type="text"
                      required
                      value={notifyContact}
                      onChange={(e) => setNotifyContact(e.target.value)}
                      placeholder="Email or WhatsApp number"
                      className="flex-1 min-h-[44px] rounded-md border border-gold/60 bg-white px-3 text-sm"
                    />
                    <button
                      type="submit"
                      className="min-h-[44px] px-4 rounded-md bg-maroon text-ivory text-sm font-medium"
                    >
                      Notify me
                    </button>
                  </form>
                )}
              </div>
            ) : (
              <div className="space-y-3">
                <div className="flex gap-3">
                  <button
                    type="button"
                    onClick={handleAdd}
                    disabled={adding}
                    className="flex-1 min-h-[50px] rounded-md bg-maroon text-ivory font-medium text-base inline-flex items-center justify-center gap-2 hover:bg-maroon-deep transition-colors disabled:opacity-60 shadow-sm"
                  >
                    <ShoppingBag className="w-5 h-5" />
                    <span>{adding ? "Adding to bag…" : `Add to bag · ${formatINR(unitPrice + addonsExtra)}`}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => toggleWishlist(product.id)}
                    aria-label="Toggle wishlist"
                    className={`min-h-[50px] min-w-[50px] rounded-md border flex items-center justify-center transition-colors ${
                      isSaved
                        ? "bg-maroon text-ivory border-maroon"
                        : "border-gold/60 text-charcoal hover:border-maroon"
                    }`}
                  >
                    <Heart className={`w-5 h-5 ${isSaved ? "fill-current" : ""}`} />
                  </button>
                </div>

                <div className="flex gap-2">
                  <a
                    href={whatsappUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="flex-1 min-h-[44px] rounded-md border border-gold/60 bg-white text-charcoal hover:border-leaf hover:text-leaf text-sm font-medium inline-flex items-center justify-center gap-2 transition-colors"
                  >
                    <MessageCircle className="w-4 h-4" />
                    <span>WhatsApp Enquiry</span>
                  </a>
                  <button
                    type="button"
                    onClick={handleShare}
                    className="min-h-[44px] px-4 rounded-md border border-gold/60 bg-white text-charcoal hover:text-maroon inline-flex items-center gap-1.5 text-sm font-medium"
                  >
                    <Share2 className="w-4 h-4" />
                    <span>Share</span>
                  </button>
                </div>
              </div>
            )}

            {/* Dispatch & Pincode Check */}
            <div className="rounded-md border temple-border p-4 space-y-3 bg-white/70">
              <div className="flex items-start gap-2.5 text-sm">
                <Truck className="w-4 h-4 text-maroon mt-0.5 shrink-0" />
                <div>
                  <span className="font-medium text-charcoal">
                    Dispatch: {product.dispatchEstimate}
                    {dyeing ? " (+ 3–5 days for dyeing)" : ""}
                  </span>
                  <p className="text-xs text-charcoal-muted mt-0.5">
                    India: free insured shipping ({settings.shipping.indiaDeliveryDays}). Worldwide: calculated at checkout.
                  </p>
                </div>
              </div>
              <form onSubmit={checkPincode} className="flex gap-2">
                <input
                  type="text"
                  maxLength={6}
                  value={pincode}
                  onChange={(e) => setPincode(e.target.value)}
                  placeholder="Enter 6-digit Indian pincode"
                  className="flex-1 min-h-[40px] rounded-md border temple-border bg-white px-3 text-sm"
                />
                <button
                  type="submit"
                  className="min-h-[40px] px-4 rounded-md border border-maroon text-maroon text-sm font-medium hover:bg-maroon hover:text-ivory transition-colors"
                >
                  Check
                </button>
              </form>
              {pinResult && (
                <p className={`text-xs font-medium ${pinResult.ok ? "text-leaf" : "text-maroon"}`}>
                  {pinResult.text}
                </p>
              )}
            </div>

            {/* Accordions: Description, Details, Wash Care, Returns */}
            <div className="divide-y divide-gold/30 border-y temple-border text-sm">
              <details open className="py-3.5">
                <summary className="font-serif text-xl text-charcoal cursor-pointer">
                  Description &amp; Specifications
                </summary>
                <p className="text-charcoal-muted leading-relaxed mt-2">{product.description}</p>
                <dl className="grid grid-cols-2 gap-y-2 gap-x-4 mt-4 text-xs sm:text-sm">
                  <dt className="text-charcoal-muted">Fabric</dt><dd className="text-charcoal font-medium">{product.fabric}</dd>
                  <dt className="text-charcoal-muted">Weave</dt><dd className="text-charcoal font-medium">{product.weave}</dd>
                  <dt className="text-charcoal-muted">Work type</dt><dd className="text-charcoal font-medium">{product.workType}</dd>
                  <dt className="text-charcoal-muted">Colour</dt><dd className="text-charcoal font-medium">{product.colour}</dd>
                  <dt className="text-charcoal-muted">Saree length</dt><dd className="text-charcoal font-medium">{product.sareeLength}</dd>
                  <dt className="text-charcoal-muted">Blouse piece</dt><dd className="text-charcoal font-medium">{product.blouseDetails}</dd>
                  <dt className="text-charcoal-muted">Weight</dt><dd className="text-charcoal font-medium">{product.weightGrams} g (approx.)</dd>
                  <dt className="text-charcoal-muted">Country of origin</dt><dd className="text-charcoal font-medium">{product.origin}</dd>
                </dl>
              </details>

              <details className="py-3.5">
                <summary className="font-serif text-xl text-charcoal cursor-pointer">
                  Care Instructions
                </summary>
                <p className="text-charcoal-muted mt-2 leading-relaxed">{product.washCare}</p>
              </details>

              <details className="py-3.5">
                <summary className="font-serif text-xl text-charcoal cursor-pointer">
                  Returns &amp; Authenticity
                </summary>
                <p className="text-charcoal-muted mt-2 leading-relaxed flex items-start gap-2">
                  <ShieldCheck className="w-4 h-4 text-maroon shrink-0 mt-0.5" />
                  <span>
                    Returns or exchanges apply only for damaged, defective or wrong items within {settings.returnWindow}, with clear photos or an unboxing video.
                  </span>
                </p>
              </details>
            </div>
          </div>
        </div>
      </div>

      {/* Verified Buyer Reviews */}
      <section className="mt-16 pt-12 border-t temple-border">
        <h2 className="font-serif text-3xl sm:text-4xl text-maroon mb-2">Verified Patron Reviews</h2>
        {reviews.length === 0 ? (
          <p className="text-sm text-charcoal-muted">
            No reviews yet. Only patrons with a verified delivered order may submit a review.
          </p>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mt-6">
            {reviews.map((r) => (
              <div key={r.id} className="rounded-md border temple-border bg-ivory-soft p-5">
                <div className="flex items-center justify-between text-xs text-charcoal-muted mb-2">
                  <span className="font-medium text-charcoal">{r.userName}</span>
                  <span>{formatDateIST(r.createdAt)}</span>
                </div>
                <p className="text-sm text-charcoal leading-relaxed">{r.comment}</p>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Related Sarees */}
      {related.length > 0 && (
        <section className="mt-16 pt-12 border-t temple-border">
          <h2 className="font-serif text-3xl sm:text-4xl text-maroon mb-8">You May Also Cherish</h2>
          <ProductGrid products={related} />
        </section>
      )}
    </div>
  );
}
