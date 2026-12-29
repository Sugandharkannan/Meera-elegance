"use client";

import React, { createContext, useCallback, useContext, useEffect, useState } from "react";
import type { AddonSelection, QuoteBreakdown, StoreSettings, UserSession } from "@/lib/types";

interface ToastMessage {
  id: number;
  text: string;
  tone: "success" | "error" | "info";
}

interface StoreContextValue {
  settings: StoreSettings;
  user: UserSession | null;
  quote: QuoteBreakdown | null;
  wishlistIds: number[];
  loadingCart: boolean;
  refreshCart: (opts?: { coupon?: string | null; country?: string; state?: string }) => Promise<QuoteBreakdown | null>;
  refreshAuth: () => Promise<void>;
  addToCart: (productId: number, qty?: number, addons?: AddonSelection) => Promise<boolean>;
  updateCartItem: (itemId: number, qty: number) => Promise<boolean>;
  removeCartItem: (itemId: number) => Promise<void>;
  toggleWishlist: (productId: number) => Promise<boolean>;
  notify: (text: string, tone?: "success" | "error" | "info") => void;
  trackEvent: (event: string, meta?: Record<string, unknown>) => void;
}

const StoreContext = createContext<StoreContextValue | null>(null);

export function StoreProvider({
  children,
  initialSettings,
}: {
  children: React.ReactNode;
  initialSettings: StoreSettings;
}) {
  const [settings] = useState<StoreSettings>(initialSettings);
  const [user, setUser] = useState<UserSession | null>(null);
  const [quote, setQuote] = useState<QuoteBreakdown | null>(null);
  const [wishlistIds, setWishlistIds] = useState<number[]>([]);
  const [loadingCart, setLoadingCart] = useState(true);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  const notify = useCallback((text: string, tone: "success" | "error" | "info" = "info") => {
    const id = Date.now() + Math.floor(Math.random() * 1000);
    setToasts((prev) => [...prev.slice(-2), { id, text, tone }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3600);
  }, []);

  const trackEvent = useCallback((event: string, meta: Record<string, unknown> = {}) => {
    try {
      void fetch("/api/v1/analytics", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ event, meta }),
      });
    } catch {
      // Non-blocking
    }
  }, []);

  const refreshCart = useCallback(
    async (opts?: { coupon?: string | null; country?: string; state?: string }) => {
      const qs = new URLSearchParams();
      if (opts?.coupon) qs.set("coupon", opts.coupon);
      if (opts?.country) qs.set("country", opts.country);
      if (opts?.state) qs.set("state", opts.state);
      const res = await fetch(`/api/v1/cart?${qs.toString()}`, { cache: "no-store" });
      if (!res.ok) {
        setLoadingCart(false);
        return null;
      }
      const data = (await res.json()) as { quote: QuoteBreakdown };
      setQuote(data.quote);
      setLoadingCart(false);
      return data.quote;
    },
    []
  );

  const refreshAuth = useCallback(async () => {
    const res = await fetch("/api/v1/auth/me", { cache: "no-store" });
    if (res.ok) {
      const data = (await res.json()) as { user: UserSession | null };
      setUser(data.user);
    }
  }, []);

  const refreshWishlist = useCallback(async () => {
    const res = await fetch("/api/v1/wishlist", { cache: "no-store" });
    if (res.ok) {
      const data = (await res.json()) as { productIds: number[] };
      setWishlistIds(data.productIds);
    }
  }, []);

  useEffect(() => {
    void refreshCart();
    void refreshAuth();
    void refreshWishlist();
  }, [refreshCart, refreshAuth, refreshWishlist]);

  const addToCart = useCallback(
    async (productId: number, qty = 1, addons?: AddonSelection) => {
      const res = await fetch("/api/v1/cart/items", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ productId, qty, addons }),
      });
      const data = await res.json();
      if (!res.ok) {
        notify(data?.error?.message || "Could not add to bag", "error");
        return false;
      }
      setQuote(data.quote);
      trackEvent("add_to_cart", { productId, qty });
      notify("Added to your bag", "success");
      return true;
    },
    [notify, trackEvent]
  );

  const updateCartItem = useCallback(
    async (itemId: number, qty: number) => {
      const res = await fetch(`/api/v1/cart/items/${itemId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ qty }),
      });
      const data = await res.json();
      if (!res.ok) {
        notify(data?.error?.message || "Could not update quantity", "error");
        return false;
      }
      setQuote(data.quote);
      return true;
    },
    [notify]
  );

  const removeCartItem = useCallback(
    async (itemId: number) => {
      const res = await fetch(`/api/v1/cart/items/${itemId}`, { method: "DELETE" });
      if (res.ok) {
        const data = await res.json();
        setQuote(data.quote);
        notify("Removed from bag", "info");
      }
    },
    [notify]
  );

  const toggleWishlist = useCallback(
    async (productId: number) => {
      const res = await fetch("/api/v1/wishlist", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ productId }),
      });
      if (!res.ok) return false;
      const data = (await res.json()) as { saved: boolean; productIds: number[] };
      setWishlistIds(data.productIds);
      notify(data.saved ? "Saved to wishlist" : "Removed from wishlist", "info");
      return data.saved;
    },
    [notify]
  );

  return (
    <StoreContext.Provider
      value={{
        settings,
        user,
        quote,
        wishlistIds,
        loadingCart,
        refreshCart,
        refreshAuth,
        addToCart,
        updateCartItem,
        removeCartItem,
        toggleWishlist,
        notify,
        trackEvent,
      }}
    >
      {children}
      {/* Toast Notifications */}
      <div
        aria-live="polite"
        className="fixed bottom-24 md:bottom-6 right-4 left-4 md:left-auto md:w-80 z-50 flex flex-col gap-2 pointer-events-none"
      >
        {toasts.map((t) => (
          <div
            key={t.id}
            className={`pointer-events-auto rounded-md border px-4 py-3 text-sm shadow-lg transition-all ${
              t.tone === "success"
                ? "bg-leaf text-ivory border-gold/40"
                : t.tone === "error"
                  ? "bg-maroon text-ivory border-gold/40"
                  : "bg-charcoal text-ivory border-gold/30"
            }`}
          >
            {t.text}
          </div>
        ))}
      </div>
    </StoreContext.Provider>
  );
}

export function useStore() {
  const ctx = useContext(StoreContext);
  if (!ctx) throw new Error("useStore must be used inside StoreProvider");
  return ctx;
}
