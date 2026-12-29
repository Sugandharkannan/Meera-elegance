import React from "react";
import Link from "next/link";
import { MapPin, ArrowRight, Camera } from "lucide-react";
import type { Product, StoreSettings } from "@/lib/types";
import { en } from "@/lib/i18n/en";
import { ProductGrid } from "./ProductGrid";

const FABRIC_TILES = [
  { label: "Paper Silk", href: "/collections/paper-silk", img: "/media/saree-maroon.jpg", note: "Featherlight sheen" },
  { label: "Organza", href: "/collections/organza", img: "/media/saree-teal-gold.jpg", note: "Peacock zari grace" },
  { label: "Tissue", href: "/collections/tissue", img: "/media/saree-crimson.jpg", note: "Bridal zari glow" },
  { label: "Satin Katan", href: "/collections/satin-katan", img: "/media/saree-red-model.jpg", note: "Handloom lustre" },
  { label: "Mashru", href: "/collections/mashru", img: "/media/saree-navy.jpg", note: "Evening brocade" },
  { label: "Gota Patti", href: "/collections/gota-patti", img: "/media/saree-collection-table.jpg", note: "Jewel-tone edit" },
];

const FAQS = [
  {
    q: "How does the tiered Festive Loom Offer work?",
    a: "Discounts apply automatically on the server: 10% off 1–2 sarees, 12% off 3–4 sarees, and 15% off 5 or more sarees. By default, coupons do not stack with tiered offers — whichever saves you more is applied.",
  },
  {
    q: "Do you ship across India and internationally?",
    a: "Yes. Shipping inside India is free and insured. International orders ship worldwide with charges calculated automatically by country and parcel weight.",
  },
  {
    q: "How long does dispatch take?",
    a: "Ready sarees dispatch in 3–4 working days. Custom dyeing adds 3–5 working days. Made-to-order weaves display their dedicated dispatch estimate on the product page.",
  },
  {
    q: "Can I request fall & pico or blouse stitching?",
    a: "Yes — select fall and pico, custom blouse stitching (with your measurements), or custom dyeing directly on each saree page before adding to your bag.",
  },
  {
    q: "What is your return policy?",
    a: "Returns or exchanges are accepted strictly for damaged, defective or wrong items within our stated return window, accompanied by photos or an unboxing video.",
  },
];

export function StorefrontHome({
  settings,
  featured,
  newArrivals,
  bestSellers,
}: {
  settings: StoreSettings;
  featured: Product[];
  newArrivals: Product[];
  bestSellers: Product[];
}) {
  return (
    <div id="storefront" className="scroll-mt-20">
      {/* Shop by Fabric */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 py-16 sm:py-20">
        <div className="flex items-end justify-between gap-4 mb-10">
          <div>
            <p className="text-xs uppercase tracking-[0.25em] text-gold font-medium mb-1">
              Curated Weaves
            </p>
            <h2 className="font-serif text-3xl sm:text-5xl text-maroon">
              {en.home.shopByFabric}
            </h2>
          </div>
          <Link
            href="/collections/all"
            className="text-sm font-medium text-maroon hover:underline inline-flex items-center gap-1 shrink-0"
          >
            {en.common.viewAll} <ArrowRight className="w-4 h-4" />
          </Link>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4">
          {FABRIC_TILES.map((tile) => (
            <Link
              key={tile.label}
              href={tile.href}
              className="group block text-center"
            >
              <div className="aspect-[4/5] rounded-md overflow-hidden border temple-border bg-ivory-soft">
                <img
                  src={tile.img}
                  alt={tile.label}
                  loading="lazy"
                  className="w-full h-full object-cover object-top group-hover:scale-105 transition-transform duration-500"
                />
              </div>
              <h3 className="font-serif text-xl text-charcoal group-hover:text-maroon mt-2.5 transition-colors">
                {tile.label}
              </h3>
              <p className="text-xs text-charcoal-muted">{tile.note}</p>
            </Link>
          ))}
        </div>

        {/* Full-width Editorial Saree Spread */}
        <div className="mt-12 rounded-lg overflow-hidden border temple-border shadow-lg relative group">
          <img
            src="/media/saree-collection-table.jpg"
            alt="Curated spectrum of jewel-toned silk sarees laid on heirloom wood"
            loading="lazy"
            className="w-full h-[260px] sm:h-[360px] md:h-[420px] object-cover group-hover:scale-[1.02] transition-transform duration-700"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-maroon-deep/85 via-charcoal/20 to-transparent flex items-end justify-between p-6 sm:p-10 gap-4">
            <div className="text-ivory max-w-xl">
              <p className="text-xs uppercase tracking-[0.26em] text-gold-soft font-medium">
                Seven Ceremonial Palettes
              </p>
              <h3 className="font-serif text-2xl sm:text-4xl mt-1 leading-tight">
                Handpicked silk drapes in temple jewel tones
              </h3>
            </div>
            <Link
              href="/collections/all"
              className="hidden sm:inline-flex min-h-[44px] items-center px-6 rounded-md bg-ivory text-maroon text-sm font-medium hover:bg-gold-soft hover:text-charcoal transition-colors shrink-0"
            >
              Explore All
            </Link>
          </div>
        </div>
      </section>

      <div className="gold-rule max-w-7xl mx-auto" />

      {/* Shop by Price Band with Royal Palace Backdrop */}
      <section className="relative overflow-hidden bg-maroon-deep text-ivory border-y border-gold/45 py-16 my-4">
        <img
          src="/media/palace-bg.jpg"
          alt=""
          aria-hidden="true"
          loading="lazy"
          className="absolute inset-0 w-full h-full object-cover object-center opacity-70"
        />
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-r from-maroon-deep/72 via-maroon-deep/52 to-maroon-deep/72"
        />
        <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6">
          <div className="text-center mb-8">
            <p className="text-xs uppercase tracking-[0.26em] text-gold-soft font-medium mb-1">
              Shop by Price
            </p>
            <h2 className="font-serif text-3xl sm:text-4xl text-ivory">
              Curated Festive Bands
            </h2>
          </div>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3 sm:gap-4">
            {[
              { label: "Under ₹5,000", sub: "Everyday & gifting", href: "/collections/under-5000" },
              { label: "Under ₹7,000", sub: "Festive staples", href: "/collections/under-7000" },
              { label: "Under ₹10,000", sub: "Celebratory drapes", href: "/collections/under-10000" },
              { label: "Under ₹15,000", sub: "Heirloom statement", href: "/collections/under-15000" },
            ].map((band) => (
              <Link
                key={band.href}
                href={band.href}
                className="min-h-[96px] rounded-md border border-gold/45 bg-maroon-deep/85 backdrop-blur-xs hover:bg-ivory hover:text-maroon p-5 flex flex-col justify-center transition-colors group shadow-md"
              >
                <span className="font-serif text-2xl sm:text-3xl text-ivory group-hover:text-maroon">
                  {band.label}
                </span>
                <span className="text-xs text-gold-soft/90 group-hover:text-charcoal-muted mt-1">
                  {band.sub}
                </span>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* Premium Edit */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 py-14">
        <div className="flex items-end justify-between gap-4 mb-8">
          <div>
            <p className="text-xs uppercase tracking-[0.25em] text-gold font-medium mb-1">
              Signature House Selection
            </p>
            <h2 className="font-serif text-3xl sm:text-5xl text-maroon">
              {en.home.premiumEdit}
            </h2>
          </div>
          <Link
            href="/collections/premium"
            className="text-sm font-medium text-maroon hover:underline inline-flex items-center gap-1"
          >
            Explore <ArrowRight className="w-4 h-4" />
          </Link>
        </div>
        <ProductGrid products={featured.slice(0, 4)} />
      </section>

      {/* New Arrivals */}
      <section className="bg-ivory-soft/65 border-y temple-border py-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6">
          <div className="flex items-end justify-between gap-4 mb-8">
            <div>
              <p className="text-xs uppercase tracking-[0.25em] text-gold font-medium mb-1">
                Freshly Unfolded
              </p>
              <h2 className="font-serif text-3xl sm:text-5xl text-maroon">
                {en.home.newArrivals}
              </h2>
            </div>
            <Link
              href="/collections/new-arrivals"
              className="text-sm font-medium text-maroon hover:underline inline-flex items-center gap-1"
            >
              View all <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
          <ProductGrid products={newArrivals.slice(0, 8)} />
        </div>
      </section>

      {/* Best Sellers (strictly computed from real orders — no fake counts!) */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 py-16">
        <div className="flex items-end justify-between gap-4 mb-8">
          <div>
            <p className="text-xs uppercase tracking-[0.25em] text-gold font-medium mb-1">
              Live Order Ranking
            </p>
            <h2 className="font-serif text-3xl sm:text-5xl text-maroon">
              {en.home.bestSellers}
            </h2>
            <p className="text-sm text-charcoal-muted mt-1">{en.home.bestSellersNote}</p>
          </div>
          <Link
            href="/collections/all?sort=best_selling"
            className="text-sm font-medium text-maroon hover:underline inline-flex items-center gap-1"
          >
            Sort all <ArrowRight className="w-4 h-4" />
          </Link>
        </div>
        <ProductGrid products={bestSellers.slice(0, 4)} />
      </section>

      {/* Weaving & Sacred Heritage Story — featuring the Kalyanam & Lord Vishnu paintings */}
      <section className="bg-maroon-deep text-ivory py-16 sm:py-24 border-y border-gold/40">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
          <div className="lg:col-span-6 space-y-5">
            <p className="text-xs uppercase tracking-[0.28em] text-gold-soft">
              Heritage & Devotion
            </p>
            <h2 className="font-serif text-4xl sm:text-5xl leading-tight text-ivory">
              {en.home.weavingStory}
            </h2>
            <p className="text-ivory/85 text-base leading-relaxed">
              Every heirloom drape begins in quiet rhythm — warp threads measured like verses,
              zari gleaming like oil lamps before dawn. Inspired by South Indian temple colour
              palettes of kumkum maroon, deep midnight indigo and antique brass, our house curates
              single-seller sarees with honest provenance, clear finishing estimates and personal care.
            </p>
            <p className="text-sm text-gold-soft/90 leading-relaxed">
              Note: Replace the demo store story, address and sacred artwork before commercial launch
              with media you own or have licensed.
            </p>
            <div className="pt-2 flex flex-wrap gap-3">
              <Link
                href="/about"
                className="min-h-[44px] inline-flex items-center px-6 rounded-md bg-ivory text-maroon font-medium text-sm hover:bg-gold-soft hover:text-charcoal transition-colors"
              >
                Read our story
              </Link>
              <Link
                href="/collections/bridal"
                className="min-h-[44px] inline-flex items-center px-6 rounded-md border border-gold/50 text-gold-soft text-sm hover:bg-maroon transition-colors"
              >
                Explore Bridal Edit
              </Link>
            </div>
          </div>

          <div className="lg:col-span-6 grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="sm:col-span-2 rounded-md overflow-hidden border border-gold/40 bg-charcoal shadow-2xl">
              <img
                src="/media/kalyanam.jpg"
                alt="Traditional divine wedding painting (demo heritage artwork)"
                loading="lazy"
                className="w-full h-auto object-cover"
              />
            </div>
            <div className="sm:col-span-2 rounded-md overflow-hidden border border-gold/30 bg-charcoal shadow-xl">
              <img
                src="/media/lord.jpg"
                alt="Sacred reclining Vishnu artwork (demo heritage artwork)"
                loading="lazy"
                className="w-full h-auto object-cover"
              />
            </div>
          </div>
        </div>
      </section>

      {/* Customer Photos Placeholder (honest — never fakes testimonials!) */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 py-16">
        <div className="rounded-lg border border-dashed border-gold/60 bg-ivory-soft/50 p-8 sm:p-12 text-center">
          <div className="w-12 h-12 rounded-full border border-gold/60 bg-ivory flex items-center justify-center mx-auto text-maroon mb-4">
            <Camera className="w-5 h-5" />
          </div>
          <h2 className="font-serif text-3xl sm:text-4xl text-maroon">
            {en.home.customerPhotos}
          </h2>
          <p className="text-sm sm:text-base text-charcoal-muted mt-2 max-w-xl mx-auto">
            {en.home.customerPhotosNote} Real patron photographs will appear here as verified buyers opt in — no invented testimonials or stock reviews are shown.
          </p>
        </div>
      </section>

      {/* Flagship Store */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 py-10">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-8 items-center rounded-lg border temple-border bg-ivory-soft p-6 sm:p-10">
          <div className="md:col-span-7 space-y-3">
            <p className="text-xs uppercase tracking-[0.25em] text-gold font-medium">
              By Appointment & Walk-in
            </p>
            <h2 className="font-serif text-3xl sm:text-4xl text-maroon">
              {en.home.storesHeading}
            </h2>
            <p className="text-base text-charcoal flex items-start gap-2 pt-1">
              <MapPin className="w-5 h-5 text-maroon shrink-0 mt-0.5" />
              <span>{settings.cityAndAddress}</span>
            </p>
            <p className="text-sm text-charcoal-muted">
              Tuesday – Sunday, 10:30 AM – 8:00 PM IST · Video draping appointments available for international patrons.
            </p>
            <div className="pt-3 flex flex-wrap gap-3">
              <a
                href={`https://maps.google.com/?q=${encodeURIComponent(settings.cityAndAddress)}`}
                target="_blank"
                rel="noreferrer"
                className="min-h-[44px] inline-flex items-center px-5 rounded-md bg-maroon text-ivory text-sm font-medium hover:bg-maroon-deep transition-colors"
              >
                Get directions
              </a>
              <Link
                href="/contact"
                className="min-h-[44px] inline-flex items-center px-5 rounded-md border border-gold/60 text-maroon text-sm font-medium hover:bg-ivory transition-colors"
              >
                Book video drape
              </Link>
            </div>
          </div>
          <div className="md:col-span-5">
            <div className="aspect-[4/3] rounded-md overflow-hidden border temple-border shadow-md">
              <img
                src="/media/saree-collection-table.jpg"
                alt="Curated silk sarees laid out at the flagship house"
                loading="lazy"
                className="w-full h-full object-cover object-center"
              />
            </div>
          </div>
        </div>
      </section>

      {/* FAQ */}
      <section className="max-w-3xl mx-auto px-4 sm:px-6 py-16">
        <div className="text-center mb-10">
          <p className="text-xs uppercase tracking-[0.25em] text-gold font-medium mb-1">
            Questions
          </p>
          <h2 className="font-serif text-3xl sm:text-5xl text-maroon">
            {en.home.faqHeading}
          </h2>
        </div>
        <div className="divide-y divide-gold/30 border-y temple-border">
          {FAQS.map((faq) => (
            <details key={faq.q} className="group py-4">
              <summary className="flex items-center justify-between cursor-pointer list-none font-serif text-xl sm:text-2xl text-charcoal group-open:text-maroon py-1">
                <span>{faq.q}</span>
                <span className="text-gold text-xl ml-4 group-open:rotate-45 transition-transform">
                  +
                </span>
              </summary>
              <p className="text-sm sm:text-base text-charcoal-muted leading-relaxed pt-2 pb-1">
                {faq.a}
              </p>
            </details>
          ))}
        </div>
      </section>
    </div>
  );
}
