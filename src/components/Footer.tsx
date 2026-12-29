"use client";

import React, { useState } from "react";
import Link from "next/link";
import { ShieldCheck, Globe, Truck, Sparkles } from "lucide-react";
import type { StoreSettings } from "@/lib/types";
import { en } from "@/lib/i18n/en";
import { useStore } from "./StoreProvider";

const ICONS = [ShieldCheck, Truck, Globe, Sparkles];

export function Footer({ settings }: { settings: StoreSettings }) {
  const { notify } = useStore();
  const [email, setEmail] = useState("");
  const [consent, setConsent] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  const handleSubscribe = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const res = await fetch("/api/v1/newsletter", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, consent }),
      });
      const data = await res.json();
      if (!res.ok) {
        notify(data?.error?.message || "Please enter a valid email.", "error");
      } else {
        notify(data.message || "Subscribed!", "success");
        setEmail("");
      }
    } finally {
      setSubmitting(false);
    }
  };

  const replayEntrance = () => {
    if (typeof window !== "undefined") {
      window.sessionStorage.removeItem("meera_entrance_seen");
      window.location.href = "/?darshan=1";
    }
  };

  return (
    <footer className="mt-20 border-t temple-border bg-ivory-soft">
      {/* Trust Strip */}
      <div className="border-b temple-border">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-10 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8">
          {en.trust.map((item, idx) => {
            const Icon = ICONS[idx] || ShieldCheck;
            return (
              <div key={item.title} className="flex items-start gap-3.5">
                <div className="w-10 h-10 rounded-full border border-gold/50 flex items-center justify-center shrink-0 text-maroon bg-ivory">
                  <Icon className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-serif text-lg font-semibold text-charcoal leading-snug">
                    {item.title}
                  </h3>
                  <p className="text-sm text-charcoal-muted mt-1 leading-relaxed">{item.body}</p>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Newsletter with Subtle Royal Palace Backdrop */}
      <div className="relative overflow-hidden bg-maroon-deep text-ivory border-b border-gold/40">
        <img
          src="/media/palace-bg.jpg"
          alt=""
          aria-hidden="true"
          loading="lazy"
          className="absolute inset-0 w-full h-full object-cover object-center opacity-65"
        />
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-b from-maroon-deep/68 via-maroon-deep/58 to-maroon-deep/78"
        />
        <div className="relative z-10 max-w-3xl mx-auto px-4 sm:px-6 py-14 text-center">
          <p className="text-xs uppercase tracking-[0.25em] text-gold-soft font-medium mb-2">
            Dispatches
          </p>
          <h2 className="font-serif text-3xl sm:text-4xl text-ivory">
            {en.home.newsletterHeading}
          </h2>
          <p className="text-sm sm:text-base text-ivory/80 mt-2 max-w-lg mx-auto">
            {en.home.newsletterSub}
          </p>
          <form onSubmit={handleSubscribe} className="mt-6 flex flex-col sm:flex-row gap-3 max-w-md mx-auto">
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              aria-label="Email address"
              className="flex-1 min-h-[44px] rounded-md border border-gold/50 bg-white px-4 text-base text-charcoal"
            />
            <button
              type="submit"
              disabled={submitting}
              className="min-h-[44px] px-6 rounded-md bg-ivory text-maroon font-medium hover:bg-gold-soft hover:text-charcoal transition-colors disabled:opacity-60"
            >
              {submitting ? "Saving…" : en.home.newsletterBtn}
            </button>
          </form>
          <label className="mt-3 inline-flex items-center gap-2 text-xs text-ivory/75 cursor-pointer">
            <input
              type="checkbox"
              checked={consent}
              onChange={(e) => setConsent(e.target.checked)}
              className="accent-gold w-4 h-4"
            />
            <span>I consent to receive occasional loom emails (unsubscribe anytime, DPDP compliant).</span>
          </label>
        </div>
      </div>

      <div className="gold-rule max-w-7xl mx-auto" />

      {/* Links Grid */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-12 grid grid-cols-2 md:grid-cols-4 gap-8 text-sm">
        <div className="col-span-2 md:col-span-1">
          <span className="font-serif text-2xl tracking-[0.22em] text-maroon font-semibold">
            {settings.brandName}
          </span>
          <p className="text-charcoal-muted mt-3 leading-relaxed">
            {settings.cityAndAddress}
          </p>
          <p className="text-charcoal-muted mt-2">
            {settings.supportPhone} · {settings.supportEmail}
          </p>
          <p className="text-xs text-charcoal-muted mt-2">GSTIN: {settings.gstin}</p>
        </div>

        <div>
          <h3 className="font-serif text-lg font-semibold text-charcoal mb-3">Collections</h3>
          <ul className="space-y-2 text-charcoal-muted">
            <li><Link href="/collections/new-arrivals" className="hover:text-maroon">New Arrivals</Link></li>
            <li><Link href="/collections/premium" className="hover:text-maroon">Premium Edit</Link></li>
            <li><Link href="/collections/bridal" className="hover:text-maroon">Bridal Edit</Link></li>
            <li><Link href="/collections/satin" className="hover:text-maroon">Satin Silk & Katan</Link></li>
            <li><Link href="/collections/offers" className="hover:text-maroon">Tiered Offers</Link></li>
          </ul>
        </div>

        <div>
          <h3 className="font-serif text-lg font-semibold text-charcoal mb-3">Patron Care</h3>
          <ul className="space-y-2 text-charcoal-muted">
            <li><Link href="/orders" className="hover:text-maroon">Track Order</Link></li>
            <li><Link href="/shipping" className="hover:text-maroon">Shipping Policy</Link></li>
            <li><Link href="/returns" className="hover:text-maroon">Returns & Refunds</Link></li>
            <li><Link href="/stores" className="hover:text-maroon">Flagship House</Link></li>
            <li><Link href="/contact" className="hover:text-maroon">Contact Us</Link></li>
          </ul>
        </div>

        <div>
          <h3 className="font-serif text-lg font-semibold text-charcoal mb-3">Legal & House</h3>
          <ul className="space-y-2 text-charcoal-muted">
            <li><Link href="/about" className="hover:text-maroon">Our Story</Link></li>
            <li><Link href="/blog" className="hover:text-maroon">Journal</Link></li>
            <li><Link href="/privacy" className="hover:text-maroon">Privacy & DPDP</Link></li>
            <li><Link href="/terms" className="hover:text-maroon">Terms of Sale</Link></li>
            <li><Link href="/grievance" className="hover:text-maroon">Grievance Officer</Link></li>
            <li><Link href="/admin" className="hover:text-maroon font-medium text-maroon">Staff Admin</Link></li>
          </ul>
        </div>
      </div>

      <div className="border-t border-gold/25 py-5 px-4 sm:px-6 text-xs text-charcoal-muted flex flex-col sm:flex-row items-center justify-between gap-2 max-w-7xl mx-auto">
        <span>© {new Date().getFullYear()} {settings.brandName}. Demo build — replace placeholder brand, GSTIN & sample media before launch.</span>
        <button
          type="button"
          onClick={replayEntrance}
          className="text-maroon hover:underline font-medium"
        >
          {en.common.replayDarshan}
        </button>
      </div>
    </footer>
  );
}
