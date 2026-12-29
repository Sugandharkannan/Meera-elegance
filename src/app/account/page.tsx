"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { LogOut, Package, Shield, Heart } from "lucide-react";
import type { OrderRecord } from "@/lib/types";
import { formatINR, formatIST } from "@/lib/money";
import { useStore } from "@/components/StoreProvider";

export default function AccountPage() {
  const { user, refreshAuth, notify } = useStore();
  const [identifier, setIdentifier] = useState("");
  const [name, setName] = useState("");
  const [otpSent, setOtpSent] = useState(false);
  const [otp, setOtp] = useState("");
  const [demoHint, setDemoHint] = useState<string | null>(null);
  const [orders, setOrders] = useState<OrderRecord[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (user) {
      fetch("/api/v1/orders", { cache: "no-store" })
        .then((r) => r.json())
        .then((d: { orders?: OrderRecord[] }) => setOrders(d.orders || []));
    }
  }, [user]);

  const requestOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      const res = await fetch("/api/v1/auth/otp/request", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ identifier }),
      });
      const data = await res.json();
      if (!res.ok) {
        notify(data?.error?.message || "Could not send OTP", "error");
        return;
      }
      setOtpSent(true);
      setDemoHint(data.message || null);
      notify("OTP generated", "success");
    } finally {
      setLoading(false);
    }
  };

  const verifyOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      const res = await fetch("/api/v1/auth/otp/verify", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ identifier, code: otp, name: name || undefined }),
      });
      const data = await res.json();
      if (!res.ok) {
        notify(data?.error?.message || "Invalid OTP", "error");
        return;
      }
      await refreshAuth();
      notify(`Welcome, ${data.user.name}`, "success");
    } finally {
      setLoading(false);
    }
  };

  const logout = async () => {
    await fetch("/api/v1/auth/logout", { method: "POST" });
    await refreshAuth();
    setOrders([]);
    setOtpSent(false);
    setOtp("");
    notify("Signed out", "info");
  };

  if (!user) {
    if (process.env.NEXT_PUBLIC_PREVIEW_MODE === "true") {
      return (
        <div className="max-w-md mx-auto px-4 sm:px-6 py-16 text-center">
          <p className="text-xs uppercase tracking-[0.25em] text-gold font-medium mb-1">Patron Access</p>
          <h1 className="font-serif text-4xl sm:text-5xl text-maroon mb-2">Preview Mode</h1>
          <p className="text-sm text-charcoal-muted mb-6">
            Account sign-in is disabled while this store is in public preview.
          </p>
          <Link href="/collections/all" className="text-maroon underline">Continue browsing</Link>
        </div>
      );
    }

    return (
      <div className="max-w-md mx-auto px-4 sm:px-6 py-16">
        <p className="text-xs uppercase tracking-[0.25em] text-gold font-medium mb-1">Patron Access</p>
        <h1 className="font-serif text-4xl sm:text-5xl text-maroon mb-2">Sign In</h1>
        <p className="text-sm text-charcoal-muted mb-6">
          Sign in securely with phone or email OTP. Your guest bag is kept automatically.
        </p>

        <div className="rounded-lg border temple-border bg-white p-6 space-y-5">
          {!otpSent ? (
            <form onSubmit={requestOtp} className="space-y-4">
              <div>
                <label className="block text-xs font-medium text-charcoal-muted mb-1">Email or mobile number</label>
                <input
                  required
                  value={identifier}
                  onChange={(e) => setIdentifier(e.target.value)}
                  placeholder="patron@example.com or 9840011111"
                  className="w-full min-h-[44px] rounded-md border temple-border px-3 text-base"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-charcoal-muted mb-1">Your name (optional)</label>
                <input
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="For new accounts"
                  className="w-full min-h-[44px] rounded-md border temple-border px-3 text-base"
                />
              </div>
              <button
                type="submit"
                disabled={loading}
                className="w-full min-h-[46px] rounded-md bg-maroon text-ivory font-medium hover:bg-maroon-deep transition-colors"
              >
                {loading ? "Sending…" : "Send OTP"}
              </button>
            </form>
          ) : (
            <form onSubmit={verifyOtp} className="space-y-4">
              {demoHint && (
                <p className="text-xs rounded-md bg-leaf/10 border border-leaf/30 text-leaf px-3 py-2">
                  {demoHint}
                </p>
              )}
              <div>
                <label className="block text-xs font-medium text-charcoal-muted mb-1">6-digit OTP</label>
                <input
                  required
                  maxLength={6}
                  value={otp}
                  onChange={(e) => setOtp(e.target.value)}
                  placeholder="123456"
                  className="w-full min-h-[44px] rounded-md border temple-border px-3 text-base tracking-[0.25em] text-center font-mono"
                />
              </div>
              <button
                type="submit"
                disabled={loading}
                className="w-full min-h-[46px] rounded-md bg-maroon text-ivory font-medium"
              >
                {loading ? "Verifying…" : "Verify & Sign In"}
              </button>
            </form>
          )}

          {process.env.NODE_ENV !== "production" && (
            <div className="pt-4 border-t temple-border text-xs text-charcoal-muted space-y-1">
              <p><strong>Demo owner account:</strong> <code>owner@meeralooms.example</code> (OTP: <code>123456</code>)</p>
              <p><strong>Demo patron account:</strong> <code>patron@example.com</code> (OTP: <code>123456</code>)</p>
            </div>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 py-12 space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b temple-border pb-6">
        <div>
          <p className="text-xs uppercase tracking-[0.25em] text-gold font-medium">Account</p>
          <h1 className="font-serif text-4xl sm:text-5xl text-maroon">{user.name}</h1>
          <p className="text-sm text-charcoal-muted mt-1">
            {user.email || user.phone} · Role: <span className="capitalize font-medium text-charcoal">{user.role.replace("_", " ")}</span>
          </p>
        </div>
        <div className="flex items-center gap-3">
          {["owner", "manager", "catalog_editor", "order_packer", "support"].includes(user.role) && (
            <Link
              href="/admin"
              className="min-h-[44px] px-5 rounded-md bg-maroon text-ivory text-sm font-medium inline-flex items-center gap-2"
            >
              <Shield className="w-4 h-4" />
              Admin Panel
            </Link>
          )}
          <button
            type="button"
            onClick={logout}
            className="min-h-[44px] px-4 rounded-md border temple-border text-charcoal text-sm font-medium inline-flex items-center gap-2 hover:text-maroon"
          >
            <LogOut className="w-4 h-4" />
            Sign out
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Link href="/wishlist" className="rounded-lg border temple-border bg-ivory-soft p-5 hover:border-maroon transition-colors">
          <Heart className="w-5 h-5 text-maroon mb-2" />
          <h2 className="font-serif text-2xl text-charcoal">Wishlist</h2>
          <p className="text-xs text-charcoal-muted">View saved sarees</p>
        </Link>
        <Link href="/orders" className="rounded-lg border temple-border bg-ivory-soft p-5 hover:border-maroon transition-colors">
          <Package className="w-5 h-5 text-maroon mb-2" />
          <h2 className="font-serif text-2xl text-charcoal">Track Order</h2>
          <p className="text-xs text-charcoal-muted">Check shipping status</p>
        </Link>
        <Link href="/privacy" className="rounded-lg border temple-border bg-ivory-soft p-5 hover:border-maroon transition-colors">
          <Shield className="w-5 h-5 text-maroon mb-2" />
          <h2 className="font-serif text-2xl text-charcoal">Data &amp; DPDP</h2>
          <p className="text-xs text-charcoal-muted">Export or request deletion</p>
        </Link>
      </div>

      <div>
        <h2 className="font-serif text-3xl text-maroon mb-4">Order History</h2>
        {orders.length === 0 ? (
          <p className="text-sm text-charcoal-muted">No orders yet.</p>
        ) : (
          <div className="space-y-3">
            {orders.map((o) => (
              <Link
                key={o.id}
                href={`/orders/${o.orderNumber}`}
                className="block rounded-md border temple-border bg-white p-4 hover:border-maroon transition-colors"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <p className="font-medium text-charcoal">{o.orderNumber}</p>
                    <p className="text-xs text-charcoal-muted">{formatIST(o.createdAt)} · {o.items.length} item(s)</p>
                  </div>
                  <div className="text-right">
                    <p className="font-medium">{formatINR(o.grandTotalPaise)}</p>
                    <p className="text-xs capitalize text-leaf">{o.status.replace(/_/g, " ")}</p>
                  </div>
                </div>
              </Link>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
