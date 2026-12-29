"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { Search } from "lucide-react";

export default function OrdersLookupPage() {
  const router = useRouter();
  const [orderNumber, setOrderNumber] = useState("");
  const [contact, setContact] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const handleLookup = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const res = await fetch(
        `/api/v1/orders?orderNumber=${encodeURIComponent(orderNumber.trim())}&contact=${encodeURIComponent(contact.trim())}`
      );
      const data = await res.json();
      if (!res.ok) {
        setError(data?.error?.message || "Order not found.");
        return;
      }
      router.push(`/orders/${data.order.orderNumber}`);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-xl mx-auto px-4 sm:px-6 py-16">
      <p className="text-xs uppercase tracking-[0.25em] text-gold font-medium mb-1">
        After Purchase
      </p>
      <h1 className="font-serif text-4xl sm:text-5xl text-maroon mb-3">Track Your Order</h1>
      <p className="text-sm sm:text-base text-charcoal-muted mb-8">
        Enter your order reference (e.g. MR-261228-XXXXXX) and the email or phone used at checkout.
      </p>

      <form onSubmit={handleLookup} className="rounded-lg border temple-border bg-white p-6 space-y-4">
        <div>
          <label className="block text-xs font-medium text-charcoal-muted mb-1">Order reference</label>
          <input
            required
            value={orderNumber}
            onChange={(e) => setOrderNumber(e.target.value)}
            placeholder="MR-..."
            className="w-full min-h-[44px] rounded-md border temple-border px-3 text-base"
          />
        </div>
        <div>
          <label className="block text-xs font-medium text-charcoal-muted mb-1">Email or phone</label>
          <input
            required
            value={contact}
            onChange={(e) => setContact(e.target.value)}
            placeholder="you@example.com or 98400..."
            className="w-full min-h-[44px] rounded-md border temple-border px-3 text-base"
          />
        </div>
        {error && <p className="text-sm text-maroon font-medium">{error}</p>}
        <button
          type="submit"
          disabled={loading}
          className="w-full min-h-[46px] rounded-md bg-maroon text-ivory font-medium inline-flex items-center justify-center gap-2 hover:bg-maroon-deep transition-colors"
        >
          <Search className="w-4 h-4" />
          <span>{loading ? "Searching…" : "Track Order"}</span>
        </button>
      </form>
    </div>
  );
}
