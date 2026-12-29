"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { ChevronDown, Pause, Play, ArrowRight } from "lucide-react";
import type { Product, StoreSettings } from "@/lib/types";
import { formatINR, effectivePricePaise } from "@/lib/money";
import { useStore } from "./StoreProvider";

function LazyVideoScene({
  src,
  poster,
  caption,
  reducedMotion,
  ctaHref,
  ctaLabel,
  sceneIndex,
  tone = "dark",
}: {
  src: string;
  poster: string;
  caption: string;
  reducedMotion: boolean;
  ctaHref?: string;
  ctaLabel?: string;
  sceneIndex: number;
  tone?: "ivory" | "dark";
}) {
  const sectionRef = useRef<HTMLElement | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const [inView, setInView] = useState(false);
  const [shouldLoad, setShouldLoad] = useState(false);
  const [paused, setPaused] = useState(false);

  useEffect(() => {
    const el = sectionRef.current;
    if (!el) return;

    const preloadObserver = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting) {
          setShouldLoad(true);
        }
      },
      { rootMargin: "450px 0px" }
    );

    const activeObserver = new IntersectionObserver(
      (entries) => {
        const visible = Boolean(entries[0]?.isIntersecting);
        setInView(visible);
        const vid = videoRef.current;
        if (!vid || reducedMotion) return;
        if (visible && !paused) {
          vid.play().catch(() => {});
        } else {
          vid.pause();
        }
      },
      { threshold: 0.22 }
    );

    preloadObserver.observe(el);
    activeObserver.observe(el);
    return () => {
      preloadObserver.disconnect();
      activeObserver.disconnect();
    };
  }, [paused, reducedMotion]);

  const togglePlay = () => {
    const vid = videoRef.current;
    if (!vid) return;
    if (vid.paused) {
      setPaused(false);
      vid.play().catch(() => {});
    } else {
      setPaused(true);
      vid.pause();
    }
  };

  if (tone === "ivory") {
    return (
      <section
        ref={sectionRef}
        aria-label={`Entrance scene ${sceneIndex}`}
        className="relative min-h-[105vh] bg-ivory-soft text-charcoal border-y temple-border"
      >
        <div className="sticky top-0 h-[100svh] w-full flex items-center justify-center overflow-hidden px-4 sm:px-6">
          <div
            className={`max-w-7xl mx-auto w-full grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center transition-all duration-1000 ease-out ${
              inView || reducedMotion ? "opacity-100 translate-y-0" : "opacity-0 translate-y-8"
            }`}
          >
            {/* Editorial Text on Ivory */}
            <div className="lg:col-span-5 text-center lg:text-left order-2 lg:order-1 space-y-4">
              <p className="text-xs uppercase tracking-[0.28em] text-gold font-semibold">
                The First Drape
              </p>
              <h2 className="font-serif text-3xl sm:text-5xl text-maroon leading-tight">
                {caption}
              </h2>
              <div className="gold-rule w-24 mx-auto lg:mx-0" />
              {ctaHref && ctaLabel && (
                <Link
                  href={ctaHref}
                  className="inline-flex items-center gap-2 min-h-[48px] px-7 rounded-md bg-maroon text-ivory font-medium hover:bg-maroon-deep transition-colors shadow-md"
                >
                  <span>{ctaLabel}</span>
                  <ArrowRight className="w-4 h-4" />
                </Link>
              )}
            </div>

            {/* Framed Video Card */}
            <div className="lg:col-span-7 order-1 lg:order-2 flex justify-center">
              <div className="relative w-full max-w-md sm:max-w-lg lg:max-w-xl aspect-[4/5] max-h-[68svh] rounded-lg overflow-hidden border temple-border bg-maroon-deep shadow-2xl">
                {reducedMotion ? (
                  <img src={poster} alt={caption} className="w-full h-full object-cover" />
                ) : (
                  <>
                    <video
                      ref={videoRef}
                      poster={poster}
                      muted
                      loop
                      playsInline
                      preload="none"
                      src={shouldLoad ? src : undefined}
                      className="w-full h-full object-cover"
                    />
                    <button
                      type="button"
                      onClick={togglePlay}
                      aria-label={paused ? "Play ambient loom video" : "Pause ambient loom video"}
                      className="tap-target absolute bottom-4 right-4 z-20 rounded-full bg-charcoal/70 border border-gold/50 text-ivory flex items-center justify-center hover:bg-charcoal transition-colors"
                    >
                      {paused ? <Play className="w-4 h-4 ml-0.5" /> : <Pause className="w-4 h-4" />}
                    </button>
                  </>
                )}
              </div>
            </div>
          </div>
        </div>
      </section>
    );
  }

  return (
    <section
      ref={sectionRef}
      aria-label={`Entrance scene ${sceneIndex}`}
      className="relative min-h-[110vh] bg-maroon-deep text-ivory"
    >
      <div className="sticky top-0 h-[100svh] w-full flex items-center justify-center overflow-hidden">
        {/* Background Media framed gracefully like temple doors opening */}
        <div
          className={`relative w-full h-full flex items-center justify-center transition-all duration-1000 ease-out ${
            inView || reducedMotion ? "opacity-100 translate-y-0" : "opacity-0 translate-y-8"
          }`}
        >
          {reducedMotion ? (
            <img
              src={poster}
              alt={caption}
              className="w-full h-full object-cover opacity-75"
            />
          ) : (
            <>
              <video
                ref={videoRef}
                poster={poster}
                muted
                loop
                playsInline
                preload="none"
                src={shouldLoad ? src : undefined}
                className="w-full h-full object-cover opacity-78"
              />
              {/* Pause / Play control in corner */}
              <button
                type="button"
                onClick={togglePlay}
                aria-label={paused ? "Play ambient loom video" : "Pause ambient loom video"}
                className="tap-target absolute bottom-20 md:bottom-8 left-5 z-20 rounded-full bg-charcoal/65 border border-gold/50 text-ivory flex items-center justify-center hover:bg-charcoal transition-colors"
              >
                {paused ? <Play className="w-4 h-4 ml-0.5" /> : <Pause className="w-4 h-4" />}
              </button>
            </>
          )}

          {/* Soft cinematic maroon scrim for legibility */}
          <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-maroon-deep/90 via-charcoal/30 to-maroon-deep/55" />

          {/* Calm editorial caption */}
          <div className="relative z-10 max-w-2xl mx-auto px-6 text-center">
            <p className="text-xs uppercase tracking-[0.28em] text-gold-soft mb-4">
              {sceneIndex === 2 ? "The First Drape" : "Craft & Movement"}
            </p>
            <h2 className="font-serif text-3xl sm:text-5xl md:text-6xl font-normal leading-tight text-ivory drop-shadow-sm">
              {caption}
            </h2>
            <div className="gold-rule w-28 mx-auto my-6" />
            {ctaHref && ctaLabel && (
              <Link
                href={ctaHref}
                className="inline-flex items-center gap-2 min-h-[48px] px-8 rounded-md bg-ivory text-maroon font-medium text-base hover:bg-gold-soft hover:text-charcoal transition-colors shadow-lg"
              >
                <span>{ctaLabel}</span>
                <ArrowRight className="w-4 h-4" />
              </Link>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}

export function EntranceExperience({
  settings,
  showcaseProducts,
  forceReplay,
}: {
  settings: StoreSettings;
  showcaseProducts: Product[];
  forceReplay?: boolean;
}) {
  const { trackEvent } = useStore();
  const [compact, setCompact] = useState(false);
  const [reducedMotion, setReducedMotion] = useState(false);
  const [revealedCount, setRevealedCount] = useState(3);
  const showcaseRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    const saveData = Boolean(
      (navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData
    );
    setReducedMotion(mq.matches || saveData);

    const onChange = () => setReducedMotion(mq.matches || saveData);
    mq.addEventListener("change", onChange);

    if (!forceReplay) {
      const seen = window.sessionStorage.getItem("meera_entrance_seen");
      if (seen === "1") {
        setCompact(true);
      }
    }

    return () => mq.removeEventListener("change", onChange);
  }, [forceReplay]);

  // Mark entrance complete when shopper reaches Scene 4 showcase
  useEffect(() => {
    const el = showcaseRef.current;
    if (!el || compact) return;
    setRevealedCount(reducedMotion ? 3 : 0);
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting) {
          window.sessionStorage.setItem("meera_entrance_seen", "1");
          trackEvent("entrance_completed");
          if (!reducedMotion) {
            setRevealedCount(1);
            setTimeout(() => setRevealedCount(2), 260);
            setTimeout(() => setRevealedCount(3), 520);
          } else {
            setRevealedCount(3);
          }
          observer.disconnect();
        }
      },
      { threshold: 0.18 }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [compact, reducedMotion, trackEvent]);

  const handleSkip = () => {
    if (typeof window !== "undefined") {
      window.sessionStorage.setItem("meera_entrance_seen", "1");
    }
    trackEvent("entrance_skipped");
    const target = document.getElementById("storefront");
    if (target) {
      target.scrollIntoView({ behavior: reducedMotion ? "auto" : "smooth" });
    }
  };

  if (!settings.entrance.enabled) {
    return null;
  }

  // Compact welcome for returning visitors within the same session
  if (compact) {
    return (
      <section className="bg-ivory-soft text-charcoal border-b temple-border">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 md:py-10 flex flex-col md:flex-row items-center justify-between gap-6">
          <div className="flex items-center gap-5">
            <div className="w-16 h-16 sm:w-20 sm:h-20 rounded-md overflow-hidden border border-gold/60 bg-maroon-deep shrink-0 shadow-sm">
              <img
                src={settings.entrance.scene1Image}
                alt={`${settings.brandName} temple welcome`}
                className="w-full h-full object-contain"
              />
            </div>
            <div>
              <h1 className="font-serif text-3xl sm:text-4xl tracking-[0.16em] text-maroon font-semibold">
                {settings.entrance.scene1Heading}
              </h1>
              <p className="text-sm sm:text-base text-charcoal-muted mt-1">
                {settings.entrance.scene1Welcome}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <Link
              href="/collections/new-arrivals"
              className="min-h-[44px] inline-flex items-center px-6 rounded-md bg-maroon text-ivory font-medium text-sm hover:bg-maroon-deep transition-colors"
            >
              Shop New Arrivals
            </Link>
            <button
              type="button"
              onClick={() => {
                window.sessionStorage.removeItem("meera_entrance_seen");
                setCompact(false);
              }}
              className="min-h-[44px] px-4 rounded-md border border-gold/60 text-maroon text-sm hover:bg-ivory transition-colors"
            >
              Full Welcome
            </button>
          </div>
        </div>
      </section>
    );
  }

  return (
    <div className="relative bg-ivory text-charcoal">
      {/* Persistent Skip to Shop control reachable by touch and keyboard from start */}
      <button
        type="button"
        onClick={handleSkip}
        className="fixed bottom-20 md:bottom-6 right-4 md:right-6 z-30 min-h-[44px] px-5 rounded-full bg-maroon text-ivory border border-gold/60 text-sm font-medium hover:bg-maroon-deep transition-colors shadow-lg"
      >
        Skip to shop
      </button>

      {/* SCENE 1: Darshan — full-width royal palace backdrop richly visible behind frame & ivory veil */}
      <section
        aria-label="Darshan welcome"
        className="relative min-h-[calc(100svh-6rem)] flex items-center bg-maroon-deep overflow-hidden border-b border-gold/50"
      >
        {/* Full-width Palace Background showing rich arches, stained glass & warm sunlight */}
        <img
          src="/media/palace-bg.jpg"
          alt=""
          aria-hidden="true"
          className="absolute inset-0 w-full h-full object-cover object-center"
        />

        {/* Delicate maroon vignette on left so palace details shine crisply around the sanctum frame */}
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-[linear-gradient(90deg,rgba(46,7,14,0.58)_0%,rgba(67,10,21,0.34)_38%,rgba(250,246,239,0.56)_60%,rgba(250,246,239,0.78)_80%,rgba(250,246,239,0.70)_100%)]"
        />
        {/* Extra gentle bottom/top edge depth */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-[linear-gradient(180deg,rgba(46,7,14,0.28)_0%,transparent_20%,transparent_80%,rgba(46,7,14,0.30)_100%)]"
        />

        <div className="relative z-10 max-w-7xl mx-auto w-full px-4 sm:px-6 py-8 md:py-12 grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center">
          {/* Sacred image completely unobstructed inside rich maroon mat with thin gold border */}
          <div className="lg:col-span-7 flex items-center justify-center">
            <div className="w-full max-w-3xl bg-maroon-deep/95 p-2 sm:p-3 rounded-lg border border-gold/75 overflow-hidden animate-darshan shadow-[0_24px_60px_rgba(0,0,0,0.55)]">
              <div className="rounded overflow-hidden border border-gold/35 bg-maroon-deep">
                <img
                  src={settings.entrance.scene1Image}
                  alt="Temple darshan welcome"
                  fetchPriority="high"
                  className="w-full h-auto max-h-[60svh] lg:max-h-[74svh] object-contain mx-auto block"
                />
              </div>
            </div>
          </div>

          {/* Clear frosted-ivory reading area beside (desktop) or below (mobile) — palace details peek gently through */}
          <div className="lg:col-span-5 text-center lg:text-left space-y-5 animate-darshan px-5 py-7 rounded-xl bg-ivory/72 backdrop-blur-[2px] lg:bg-transparent lg:backdrop-blur-none border border-gold/35 lg:border-0 shadow-lg lg:shadow-none">
            <p className="text-xs uppercase tracking-[0.28em] text-maroon-deep font-semibold drop-shadow-[0_1px_0_rgba(255,255,255,0.65)]">
              Elegance · Heritage Sarees
            </p>
            <h1 className="font-serif text-5xl sm:text-6xl lg:text-7xl tracking-[0.22em] font-semibold text-maroon-deep leading-none drop-shadow-[0_1px_2px_rgba(255,255,255,0.7)]">
              {settings.entrance.scene1Heading}
            </h1>
            <div className="gold-rule w-24 mx-auto lg:mx-0" />
            <p className="font-serif text-xl sm:text-2xl text-charcoal font-medium leading-relaxed max-w-md mx-auto lg:mx-0 drop-shadow-[0_1px_1px_rgba(255,255,255,0.65)]">
              {settings.entrance.scene1Welcome}
            </p>
            <div className="pt-4 flex flex-col items-center lg:items-start gap-2 text-maroon-deep">
              <span className="text-xs uppercase tracking-[0.28em] font-semibold">
                Scroll to enter
              </span>
              <ChevronDown className="w-5 h-5 text-maroon-deep animate-cue" aria-hidden="true" />
            </div>
          </div>
        </div>
      </section>

      {/* SCENE 2: First scroll video — balanced soft ivory lookbook frame */}
      <LazyVideoScene
        src={settings.entrance.scene2Video}
        poster={settings.entrance.scene2Poster}
        caption={settings.entrance.scene2Text}
        reducedMotion={reducedMotion}
        sceneIndex={2}
        tone="ivory"
      />

      {/* SCENE 3: Second scroll video — deep maroon contrast band with Shop button */}
      <LazyVideoScene
        src={settings.entrance.scene3Video}
        poster={settings.entrance.scene3Poster}
        caption={settings.entrance.scene3Text}
        reducedMotion={reducedMotion}
        ctaHref="/collections/all"
        ctaLabel={settings.entrance.scene3ButtonLabel}
        sceneIndex={3}
        tone="dark"
      />

      {/* SCENE 4: Three sample sarees in 4:5 cards revealing one after another */}
      <section
        ref={showcaseRef}
        aria-label={settings.entrance.scene4Heading}
        className="bg-ivory text-charcoal py-16 sm:py-24 px-4 sm:px-6 border-b temple-border"
      >
        <div className="max-w-7xl mx-auto">
          <div className="text-center max-w-2xl mx-auto mb-12">
            <p className="text-xs uppercase tracking-[0.28em] text-gold font-medium mb-2">
              First Glimpse
            </p>
            <h2 className="font-serif text-4xl sm:text-5xl text-maroon">
              {settings.entrance.scene4Heading}
            </h2>
            <p className="text-sm sm:text-base text-charcoal-muted mt-3">
              Demo catalogue drapes sourced from your uploaded sample imagery — tap any piece to view its details.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            {showcaseProducts.slice(0, 3).map((product, idx) => {
              const price = effectivePricePaise(product.pricePaise, product.salePricePaise);
              const revealed = idx < revealedCount || reducedMotion;
              return (
                <Link
                  key={product.id}
                  href={`/products/${product.slug}`}
                  className={`group block transition-all duration-700 ease-out ${
                    revealed ? "opacity-100 translate-y-0" : "opacity-0 translate-y-8"
                  }`}
                >
                  <div className="relative aspect-[4/5] w-full overflow-hidden rounded-md bg-ivory-soft border temple-border shadow-md">
                    <img
                      src={product.images[0]?.url || "/media/saree-maroon.jpg"}
                      alt={product.name}
                      className="w-full h-full object-cover object-top group-hover:scale-[1.03] transition-transform duration-700"
                    />
                    {product.badge && (
                      <span className="absolute top-3 left-3 px-2.5 py-1 rounded-sm bg-ivory/95 text-maroon text-xs font-medium tracking-wide border border-gold/40">
                        {product.badge}
                      </span>
                    )}
                  </div>
                  <div className="mt-4 text-center">
                    <p className="text-xs uppercase tracking-[0.18em] text-gold">{product.fabric}</p>
                    <h3 className="font-serif text-2xl text-charcoal group-hover:text-maroon transition-colors mt-1">
                      {product.name}
                    </h3>
                    <p className="text-sm text-charcoal-muted mt-1">{formatINR(price)}</p>
                  </div>
                </Link>
              );
            })}
          </div>
        </div>
      </section>
    </div>
  );
}
