"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  BarChart3,
  Download,
  FileText,
  Package,
  Plus,
  Settings,
  ShieldCheck,
  Tag,
} from "lucide-react";
import type { OrderRecord, Product, StoreSettings } from "@/lib/types";
import { formatINR, formatIST } from "@/lib/money";
import { useStore } from "@/components/StoreProvider";

type Tab = "dashboard" | "products" | "add" | "orders" | "settings" | "coupons" | "audit";

interface OverviewData {
  metrics: {
    totalSalesPaise: number;
    paidOrdersCount: number;
    averageOrderValuePaise: number;
    lowStockCount: number;
    activeCartsCount: number;
    failedPaymentsCount: number;
    totalProducts: number;
  };
  lowStock: Array<{ id: number; sku: string; name: string; availableQty: number; reservedQty: number }>;
  topProducts: Array<{ id: number; sku: string; name: string; salesCount: number; pricePaise: number }>;
  recentAudit: Array<{
    id: number;
    actor_label: string;
    action: string;
    entity_type: string;
    entity_id: string;
    created_at: string;
  }>;
}

const ORDER_STATUSES = [
  "pending_payment",
  "paid",
  "processing",
  "finishing",
  "packed",
  "shipped",
  "delivered",
  "cancelled",
  "return_requested",
  "refunded",
  "stock_conflict_refund",
];

export default function AdminPage() {
  const { user, refreshAuth, notify } = useStore();
  const [tab, setTab] = useState<Tab>("dashboard");
  const [overview, setOverview] = useState<OverviewData | null>(null);
  const [products, setProducts] = useState<Product[]>([]);
  const [orders, setOrders] = useState<OrderRecord[]>([]);
  const [settingsForm, setSettingsForm] = useState<StoreSettings | null>(null);
  const [coupons, setCoupons] = useState<Array<{ code: string; description: string; discount_type: string; value: number; min_order_paise: number; active: number }>>([]);
  const [loginLoading, setLoginLoading] = useState(false);

  // Quick 2-minute Add Saree form
  const [newProd, setNewProd] = useState({
    name: "",
    sku: "",
    fabric: "Tissue",
    colour: "Maroon",
    priceRupees: "8500",
    salePriceRupees: "",
    stockQty: "1",
    description: "",
    imageUrl: "/media/saree-maroon.jpg",
    badge: "New",
    published: true,
  });

  // Coupon form
  const [couponCode, setCouponCode] = useState("");
  const [couponDesc, setCouponDesc] = useState("");
  const [couponType, setCouponType] = useState<"percent" | "flat_paise">("percent");
  const [couponValue, setCouponValue] = useState("15");
  const [couponMin, setCouponMin] = useState("5000");

  const isStaff = Boolean(
    user && ["owner", "manager", "catalog_editor", "order_packer", "support"].includes(user.role)
  );

  const loadAll = useCallback(async () => {
    if (!isStaff) return;
    const [ov, pr, or, st, cp] = await Promise.all([
      fetch("/api/v1/admin/overview", { cache: "no-store" }),
      fetch("/api/v1/admin/products", { cache: "no-store" }),
      fetch("/api/v1/admin/orders", { cache: "no-store" }),
      fetch("/api/v1/admin/settings", { cache: "no-store" }),
      fetch("/api/v1/admin/coupons", { cache: "no-store" }),
    ]);
    if (ov.ok) setOverview(await ov.json());
    if (pr.ok) {
      const d = await pr.json();
      setProducts(d.items || []);
    }
    if (or.ok) {
      const d = await or.json();
      setOrders(d.orders || []);
    }
    if (st.ok) {
      const d = await st.json();
      setSettingsForm(d.settings);
    }
    if (cp.ok) {
      const d = await cp.json();
      setCoupons(d.coupons || []);
    }
  }, [isStaff]);

  useEffect(() => {
    void loadAll();
  }, [loadAll]);

  const demoOwnerSignIn = async () => {
    setLoginLoading(true);
    try {
      await fetch("/api/v1/auth/otp/request", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ identifier: "owner@meeralooms.example" }),
      });
      const v = await fetch("/api/v1/auth/otp/verify", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ identifier: "owner@meeralooms.example", code: "123456" }),
      });
      if (v.ok) {
        await refreshAuth();
        notify("Signed in as demo Store Owner", "success");
      }
    } finally {
      setLoginLoading(false);
    }
  };

  if (!isStaff) {
    return (
      <div className="max-w-lg mx-auto px-4 py-20 text-center space-y-5">
        <ShieldCheck className="w-12 h-12 text-maroon mx-auto" />
        <h1 className="font-serif text-4xl sm:text-5xl text-maroon">Staff Admin Panel</h1>
        <p className="text-sm sm:text-base text-charcoal-muted">
          {process.env.NEXT_PUBLIC_PREVIEW_MODE === "true"
            ? "Admin access is disabled in this public preview."
            : "Sign in with an owner or staff role to manage sarees, inventory, orders, entrance scenes and offers."}
        </p>
        {process.env.NEXT_PUBLIC_PREVIEW_MODE !== "true" && (
          <>
            <div className="flex flex-col sm:flex-row gap-3 justify-center">
              {process.env.NODE_ENV !== "production" && (
                <button
                  type="button"
                  disabled={loginLoading}
                  onClick={demoOwnerSignIn}
                  className="min-h-[46px] px-6 rounded-md bg-maroon text-ivory font-medium hover:bg-maroon-deep transition-colors"
                >
                  {loginLoading ? "Signing in…" : "One-Click Demo Owner Sign In"}
                </button>
              )}
              <Link
                href="/account"
                className="min-h-[46px] inline-flex items-center justify-center px-6 rounded-md border border-gold/60 text-maroon font-medium"
              >
                Sign in with OTP
              </Link>
            </div>
            {process.env.NODE_ENV !== "production" && (
              <p className="text-xs text-charcoal-muted">
                Demo email: <code>owner@meeralooms.example</code> · OTP: <code>123456</code>.
              </p>
            )}
          </>
        )}
      </div>
    );
  }

  const handleCreateProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch("/api/v1/admin/products", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name: newProd.name,
        sku: newProd.sku,
        fabric: newProd.fabric,
        colour: newProd.colour,
        priceRupees: Number(newProd.priceRupees),
        salePriceRupees: newProd.salePriceRupees ? Number(newProd.salePriceRupees) : null,
        stockQty: Number(newProd.stockQty),
        description: newProd.description || `Handcrafted ${newProd.fabric} saree in ${newProd.colour}.`,
        imageUrl: newProd.imageUrl,
        badge: newProd.badge || null,
        published: newProd.published,
      }),
    });
    const data = await res.json();
    if (!res.ok) {
      notify(data?.error?.message || "Could not publish saree", "error");
      return;
    }
    notify(`Published "${data.product.name}"`, "success");
    setNewProd({
      name: "",
      sku: "",
      fabric: "Tissue",
      colour: "Maroon",
      priceRupees: "8500",
      salePriceRupees: "",
      stockQty: "1",
      description: "",
      imageUrl: "/media/saree-maroon.jpg",
      badge: "New",
      published: true,
    });
    setTab("products");
    void loadAll();
  };

  const adjustStock = async (p: Product, nextStock: number) => {
    const res = await fetch(`/api/v1/admin/products/${p.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ stockQty: Math.max(0, nextStock) }),
    });
    if (res.ok) {
      notify(`Stock updated for ${p.sku}`, "success");
      void loadAll();
    }
  };

  const togglePublish = async (p: Product) => {
    const res = await fetch(`/api/v1/admin/products/${p.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ published: !p.published }),
    });
    if (res.ok) {
      notify(`${p.sku} ${!p.published ? "published" : "hidden"}`, "info");
      void loadAll();
    }
  };

  const updateOrderStatus = async (orderId: number, status: string, trackingNumber?: string) => {
    const res = await fetch(`/api/v1/admin/orders/${orderId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status, trackingNumber }),
    });
    if (res.ok) {
      notify(`Order updated to ${status.replace(/_/g, " ")}`, "success");
      void loadAll();
    }
  };

  const saveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!settingsForm) return;
    const res = await fetch("/api/v1/admin/settings", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(settingsForm),
    });
    if (res.ok) {
      notify("Store & Entrance settings saved", "success");
      void loadAll();
    }
  };

  const saveCoupon = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch("/api/v1/admin/coupons", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        code: couponCode,
        description: couponDesc,
        discountType: couponType,
        value: couponType === "flat_paise" ? Number(couponValue) * 100 : Number(couponValue),
        minOrderRupees: Number(couponMin),
      }),
    });
    if (res.ok) {
      notify("Coupon saved", "success");
      setCouponCode("");
      setCouponDesc("");
      void loadAll();
    }
  };

  const TABS: Array<{ id: Tab; label: string; icon: React.ComponentType<{ className?: string }> }> = [
    { id: "dashboard", label: "Dashboard", icon: BarChart3 },
    { id: "add", label: "Add Saree", icon: Plus },
    { id: "products", label: "Catalogue", icon: Package },
    { id: "orders", label: "Orders", icon: FileText },
    { id: "settings", label: "Entrance & Store", icon: Settings },
    { id: "coupons", label: "Coupons", icon: Tag },
    { id: "audit", label: "Audit Log", icon: ShieldCheck },
  ];

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 sm:py-12 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b temple-border pb-4">
        <div>
          <p className="text-xs uppercase tracking-[0.25em] text-gold font-medium">
            Owner Operations
          </p>
          <h1 className="font-serif text-4xl text-maroon">Store Admin</h1>
        </div>
        <div className="flex items-center gap-2 text-xs">
          <span className="px-3 py-1.5 rounded-full bg-ivory-soft border temple-border text-charcoal">
            {user?.name} ({user?.role})
          </span>
          <a
            href="/api/v1/admin/products/csv"
            className="min-h-[38px] inline-flex items-center gap-1.5 px-3 rounded-md border border-gold/60 text-maroon font-medium hover:bg-ivory-soft"
          >
            <Download className="w-3.5 h-3.5" />
            Export CSV
          </a>
        </div>
      </div>

      {/* Responsive Tab Bar */}
      <div className="flex gap-2 overflow-x-auto pb-2">
        {TABS.map(({ id, label, icon: Icon }) => (
          <button
            key={id}
            type="button"
            onClick={() => setTab(id)}
            className={`min-h-[42px] px-4 rounded-md text-sm font-medium inline-flex items-center gap-1.5 whitespace-nowrap border transition-colors ${
              tab === id
                ? "bg-maroon text-ivory border-maroon"
                : "bg-white text-charcoal temple-border hover:border-maroon"
            }`}
          >
            <Icon className="w-4 h-4" />
            {label}
          </button>
        ))}
      </div>

      {/* DASHBOARD */}
      {tab === "dashboard" && overview && (
        <div className="space-y-6">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            {[
              { label: "Paid Revenue", val: formatINR(overview.metrics.totalSalesPaise) },
              { label: "Paid Orders", val: String(overview.metrics.paidOrdersCount) },
              { label: "Avg Order Value", val: formatINR(overview.metrics.averageOrderValuePaise) },
              { label: "Low Stock SKUs", val: String(overview.metrics.lowStockCount) },
              { label: "Active Carts", val: String(overview.metrics.activeCartsCount) },
              { label: "Failed Payments", val: String(overview.metrics.failedPaymentsCount) },
              { label: "Total Sarees", val: String(overview.metrics.totalProducts) },
            ].map((card) => (
              <div key={card.label} className="rounded-lg border temple-border bg-white p-5">
                <p className="text-xs uppercase tracking-wider text-charcoal-muted">{card.label}</p>
                <p className="font-serif text-3xl text-maroon mt-1">{card.val}</p>
              </div>
            ))}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="rounded-lg border temple-border bg-ivory-soft p-5">
              <h2 className="font-serif text-2xl text-maroon mb-3">Low Stock Watch</h2>
              {overview.lowStock.length === 0 ? (
                <p className="text-sm text-charcoal-muted">All SKUs have healthy stock.</p>
              ) : (
                <ul className="space-y-2 text-sm">
                  {overview.lowStock.map((p) => (
                    <li key={p.id} className="flex justify-between items-center border-b border-gold/20 pb-1.5">
                      <span>{p.name} <span className="text-xs text-charcoal-muted">({p.sku})</span></span>
                      <span className={p.availableQty === 0 ? "text-maroon font-semibold" : "text-charcoal"}>
                        {p.availableQty} avail ({p.reservedQty} res.)
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </div>
            <div className="rounded-lg border temple-border bg-ivory-soft p-5">
              <h2 className="font-serif text-2xl text-maroon mb-3">Top Selling (Real Sales)</h2>
              <ul className="space-y-2 text-sm">
                {overview.topProducts.map((p) => (
                  <li key={p.id} className="flex justify-between items-center border-b border-gold/20 pb-1.5">
                    <span>{p.name}</span>
                    <span className="font-medium">{p.salesCount} sold</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      )}

      {/* ADD SAREE (UNDER 2 MIN FROM PHONE) */}
      {tab === "add" && (
        <form onSubmit={handleCreateProduct} className="max-w-2xl rounded-lg border temple-border bg-white p-6 space-y-4">
          <h2 className="font-serif text-3xl text-maroon">Publish a Saree</h2>
          <p className="text-xs text-charcoal-muted">Mobile-friendly form — publish in under 2 minutes.</p>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="sm:col-span-2">
              <label className="block text-xs font-medium text-charcoal-muted mb-1">Saree Name *</label>
              <input required value={newProd.name} onChange={(e) => setNewProd({ ...newProd, name: e.target.value })} placeholder="e.g. Kanchana Wine Tissue Saree" className="w-full min-h-[44px] rounded-md border temple-border px-3 text-base" />
            </div>
            <div>
              <label className="block text-xs font-medium text-charcoal-muted mb-1">SKU *</label>
              <input required value={newProd.sku} onChange={(e) => setNewProd({ ...newProd, sku: e.target.value })} placeholder="MR-TIS-101" className="w-full min-h-[44px] rounded-md border temple-border px-3 text-base" />
            </div>
            <div>
              <label className="block text-xs font-medium text-charcoal-muted mb-1">Fabric *</label>
              <select value={newProd.fabric} onChange={(e) => setNewProd({ ...newProd, fabric: e.target.value })} className="w-full min-h-[44px] rounded-md border temple-border px-3 text-base bg-white">
                {["Tissue", "Paper Silk", "Organza", "Kora", "Satin Silk", "Satin Katan", "Mashru Crepe", "Mashru Katan", "Crepe Silk", "Dupion", "Gota Patti"].map((f) => (
                  <option key={f} value={f}>{f}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-charcoal-muted mb-1">Colour *</label>
              <input required value={newProd.colour} onChange={(e) => setNewProd({ ...newProd, colour: e.target.value })} className="w-full min-h-[44px] rounded-md border temple-border px-3 text-base" />
            </div>
            <div>
              <label className="block text-xs font-medium text-charcoal-muted mb-1">Stock Quantity *</label>
              <input type="number" min={0} required value={newProd.stockQty} onChange={(e) => setNewProd({ ...newProd, stockQty: e.target.value })} className="w-full min-h-[44px] rounded-md border temple-border px-3 text-base" />
            </div>
            <div>
              <label className="block text-xs font-medium text-charcoal-muted mb-1">MRP (₹) *</label>
              <input type="number" min={100} required value={newProd.priceRupees} onChange={(e) => setNewProd({ ...newProd, priceRupees: e.target.value })} className="w-full min-h-[44px] rounded-md border temple-border px-3 text-base" />
            </div>
            <div>
              <label className="block text-xs font-medium text-charcoal-muted mb-1">Sale Price (₹, optional)</label>
              <input type="number" min={100} value={newProd.salePriceRupees} onChange={(e) => setNewProd({ ...newProd, salePriceRupees: e.target.value })} className="w-full min-h-[44px] rounded-md border temple-border px-3 text-base" />
            </div>
            <div className="sm:col-span-2">
              <label className="block text-xs font-medium text-charcoal-muted mb-1">Image URL (pick local demo media or uploaded CDN URL)</label>
              <select value={newProd.imageUrl} onChange={(e) => setNewProd({ ...newProd, imageUrl: e.target.value })} className="w-full min-h-[44px] rounded-md border temple-border px-3 text-base bg-white">
                <option value="/media/saree-maroon.jpg">Maroon Tissue Silk (sample)</option>
                <option value="/media/saree-crimson.jpg">Crimson Bridal Katan (sample)</option>
                <option value="/media/saree-navy.jpg">Midnight Navy Brocade (sample)</option>
              </select>
            </div>
            <div className="sm:col-span-2">
              <label className="block text-xs font-medium text-charcoal-muted mb-1">Short description</label>
              <textarea rows={3} value={newProd.description} onChange={(e) => setNewProd({ ...newProd, description: e.target.value })} className="w-full rounded-md border temple-border p-3 text-base" />
            </div>
          </div>
          <button type="submit" className="w-full min-h-[48px] rounded-md bg-maroon text-ivory font-medium text-base">
            Publish Saree Immediately
          </button>
        </form>
      )}

      {/* CATALOGUE */}
      {tab === "products" && (
        <div className="overflow-x-auto rounded-lg border temple-border bg-white">
          <table className="w-full text-sm text-left">
            <thead className="bg-ivory-soft border-b temple-border text-xs uppercase text-charcoal-muted">
              <tr>
                <th className="p-3">Saree</th>
                <th className="p-3">SKU</th>
                <th className="p-3">Price</th>
                <th className="p-3">Stock (Avail / Res.)</th>
                <th className="p-3">Status</th>
                <th className="p-3">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gold/20">
              {products.map((p) => (
                <tr key={p.id}>
                  <td className="p-3 flex items-center gap-3 min-w-[200px]">
                    <img src={p.images[0]?.url || "/media/saree-maroon.jpg"} alt={p.name} className="w-10 h-12 rounded object-cover border temple-border" />
                    <div>
                      <p className="font-medium text-charcoal">{p.name}</p>
                      <p className="text-xs text-charcoal-muted">{p.fabric} · {p.colour}</p>
                    </div>
                  </td>
                  <td className="p-3 font-mono text-xs">{p.sku}</td>
                  <td className="p-3">{formatINR(p.salePricePaise ?? p.pricePaise)}</td>
                  <td className="p-3">
                    <div className="inline-flex items-center gap-2">
                      <button type="button" onClick={() => adjustStock(p, p.stockQty - 1)} className="w-7 h-7 rounded border temple-border">−</button>
                      <span className="font-medium">{p.availableQty}</span>
                      <span className="text-xs text-charcoal-muted">({p.reservedQty}r)</span>
                      <button type="button" onClick={() => adjustStock(p, p.stockQty + 1)} className="w-7 h-7 rounded border temple-border">+</button>
                    </div>
                  </td>
                  <td className="p-3">
                    <span className={`px-2 py-0.5 rounded-full text-xs ${p.published ? "bg-leaf/15 text-leaf" : "bg-ivory-soft text-charcoal-muted"}`}>
                      {p.published ? "Live" : "Hidden"}
                    </span>
                  </td>
                  <td className="p-3 whitespace-nowrap space-x-2">
                    <button type="button" onClick={() => togglePublish(p)} className="text-xs text-maroon hover:underline">
                      {p.published ? "Hide" : "Publish"}
                    </button>
                    <Link href={`/products/${p.slug}`} className="text-xs text-charcoal-muted hover:underline">
                      View
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* ORDERS BOARD */}
      {tab === "orders" && (
        <div className="space-y-4">
          {orders.length === 0 ? (
            <p className="text-sm text-charcoal-muted">No orders placed yet. Complete a test checkout to manage it here.</p>
          ) : (
            orders.map((o) => (
              <div key={o.id} className="rounded-lg border temple-border bg-white p-5 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <Link href={`/orders/${o.orderNumber}`} className="font-serif text-2xl text-maroon hover:underline">
                      {o.orderNumber}
                    </Link>
                    <p className="text-xs text-charcoal-muted">
                      {o.customerName} · {o.guestEmail} · {formatIST(o.createdAt)}
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="font-semibold text-base">{formatINR(o.grandTotalPaise)}</p>
                    <p className="text-xs capitalize text-leaf">{o.status.replace(/_/g, " ")}</p>
                  </div>
                </div>
                <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-gold/20">
                  <select
                    aria-label={`Update status for ${o.orderNumber}`}
                    defaultValue={o.status}
                    onChange={(e) => updateOrderStatus(o.id, e.target.value)}
                    className="min-h-[38px] rounded-md border temple-border px-2.5 text-sm bg-white"
                  >
                    {ORDER_STATUSES.map((s) => (
                      <option key={s} value={s}>{s.replace(/_/g, " ")}</option>
                    ))}
                  </select>
                  <button
                    type="button"
                    onClick={() => {
                      const awb = window.prompt("Enter Shiprocket AWB / Tracking Number:", o.trackingNumber || "SR123456789");
                      if (awb) void updateOrderStatus(o.id, "shipped", awb);
                    }}
                    className="min-h-[38px] px-3 rounded-md border border-gold/60 text-maroon text-xs font-medium"
                  >
                    Mark Shipped + AWB
                  </button>
                  <Link href={`/orders/${o.orderNumber}`} className="min-h-[38px] inline-flex items-center px-3 rounded-md bg-ivory-soft text-xs font-medium">
                    Print Invoice
                  </Link>
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {/* ENTRANCE & STORE SETTINGS */}
      {tab === "settings" && settingsForm && (
        <form onSubmit={saveSettings} className="max-w-3xl rounded-lg border temple-border bg-white p-6 space-y-6">
          <h2 className="font-serif text-3xl text-maroon">Entrance &amp; Business Settings</h2>
          <p className="text-xs text-charcoal-muted">Edit brand details, Darshan entrance scenes, tiered offer rates &amp; GSTIN without code.</p>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-charcoal-muted mb-1">Brand Name</label>
              <input value={settingsForm.brandName} onChange={(e) => setSettingsForm({ ...settingsForm, brandName: e.target.value })} className="w-full min-h-[42px] rounded-md border temple-border px-3 text-sm" />
            </div>
            <div>
              <label className="block text-xs font-medium text-charcoal-muted mb-1">GSTIN</label>
              <input value={settingsForm.gstin} onChange={(e) => setSettingsForm({ ...settingsForm, gstin: e.target.value })} className="w-full min-h-[42px] rounded-md border temple-border px-3 text-sm" />
            </div>
            <div className="sm:col-span-2">
              <label className="block text-xs font-medium text-charcoal-muted mb-1">Store Address</label>
              <input value={settingsForm.cityAndAddress} onChange={(e) => setSettingsForm({ ...settingsForm, cityAndAddress: e.target.value })} className="w-full min-h-[42px] rounded-md border temple-border px-3 text-sm" />
            </div>
            <div>
              <label className="block text-xs font-medium text-charcoal-muted mb-1">Support Phone</label>
              <input value={settingsForm.supportPhone} onChange={(e) => setSettingsForm({ ...settingsForm, supportPhone: e.target.value })} className="w-full min-h-[42px] rounded-md border temple-border px-3 text-sm" />
            </div>
            <div>
              <label className="block text-xs font-medium text-charcoal-muted mb-1">Support Email</label>
              <input value={settingsForm.supportEmail} onChange={(e) => setSettingsForm({ ...settingsForm, supportEmail: e.target.value })} className="w-full min-h-[42px] rounded-md border temple-border px-3 text-sm" />
            </div>
          </div>

          <div className="pt-4 border-t temple-border space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="font-serif text-2xl text-charcoal">Section 5A Entrance Controls</h3>
              <label className="inline-flex items-center gap-2 text-sm cursor-pointer">
                <input
                  type="checkbox"
                  checked={settingsForm.entrance.enabled}
                  onChange={(e) =>
                    setSettingsForm({
                      ...settingsForm,
                      entrance: { ...settingsForm.entrance, enabled: e.target.checked },
                    })
                  }
                  className="accent-maroon w-4 h-4"
                />
                <span>Entrance Enabled</span>
              </label>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium text-charcoal-muted mb-1">Scene 1 Heading</label>
                <input value={settingsForm.entrance.scene1Heading} onChange={(e) => setSettingsForm({ ...settingsForm, entrance: { ...settingsForm.entrance, scene1Heading: e.target.value } })} className="w-full min-h-[42px] rounded-md border temple-border px-3 text-sm" />
              </div>
              <div>
                <label className="block text-xs font-medium text-charcoal-muted mb-1">Scene 1 Image URL</label>
                <input value={settingsForm.entrance.scene1Image} onChange={(e) => setSettingsForm({ ...settingsForm, entrance: { ...settingsForm.entrance, scene1Image: e.target.value } })} className="w-full min-h-[42px] rounded-md border temple-border px-3 text-sm" />
              </div>
              <div className="sm:col-span-2">
                <label className="block text-xs font-medium text-charcoal-muted mb-1">Scene 1 Welcome Line</label>
                <input value={settingsForm.entrance.scene1Welcome} onChange={(e) => setSettingsForm({ ...settingsForm, entrance: { ...settingsForm.entrance, scene1Welcome: e.target.value } })} className="w-full min-h-[42px] rounded-md border temple-border px-3 text-sm" />
              </div>
              <div className="sm:col-span-2">
                <label className="block text-xs font-medium text-charcoal-muted mb-1">Scene 2 Line (sample_1 video)</label>
                <input value={settingsForm.entrance.scene2Text} onChange={(e) => setSettingsForm({ ...settingsForm, entrance: { ...settingsForm.entrance, scene2Text: e.target.value } })} className="w-full min-h-[42px] rounded-md border temple-border px-3 text-sm" />
              </div>
              <div className="sm:col-span-2">
                <label className="block text-xs font-medium text-charcoal-muted mb-1">Scene 3 Line (sample_2 video)</label>
                <input value={settingsForm.entrance.scene3Text} onChange={(e) => setSettingsForm({ ...settingsForm, entrance: { ...settingsForm.entrance, scene3Text: e.target.value } })} className="w-full min-h-[42px] rounded-md border temple-border px-3 text-sm" />
              </div>
            </div>
          </div>

          <div className="pt-4 border-t temple-border space-y-3">
            <h3 className="font-serif text-2xl text-charcoal">Tiered Offer Rules</h3>
            <div className="grid grid-cols-3 gap-3 text-sm">
              <div>
                <label className="block text-xs text-charcoal-muted mb-1">1–2 sarees (%)</label>
                <input type="number" value={settingsForm.offers.tier1Percent} onChange={(e) => setSettingsForm({ ...settingsForm, offers: { ...settingsForm.offers, tier1Percent: Number(e.target.value) } })} className="w-full min-h-[40px] rounded border temple-border px-2" />
              </div>
              <div>
                <label className="block text-xs text-charcoal-muted mb-1">3–4 sarees (%)</label>
                <input type="number" value={settingsForm.offers.tier2Percent} onChange={(e) => setSettingsForm({ ...settingsForm, offers: { ...settingsForm.offers, tier2Percent: Number(e.target.value) } })} className="w-full min-h-[40px] rounded border temple-border px-2" />
              </div>
              <div>
                <label className="block text-xs text-charcoal-muted mb-1">5+ sarees (%)</label>
                <input type="number" value={settingsForm.offers.tier3Percent} onChange={(e) => setSettingsForm({ ...settingsForm, offers: { ...settingsForm.offers, tier3Percent: Number(e.target.value) } })} className="w-full min-h-[40px] rounded border temple-border px-2" />
              </div>
            </div>
            <label className="inline-flex items-center gap-2 text-sm cursor-pointer">
              <input type="checkbox" checked={settingsForm.offers.couponsStackWithOffers} onChange={(e) => setSettingsForm({ ...settingsForm, offers: { ...settingsForm.offers, couponsStackWithOffers: e.target.checked } })} className="accent-maroon w-4 h-4" />
              <span>Allow coupons to stack with tiered offers</span>
            </label>
          </div>

          <button type="submit" className="min-h-[48px] px-8 rounded-md bg-maroon text-ivory font-medium">
            Save All Settings
          </button>
        </form>
      )}

      {/* COUPONS */}
      {tab === "coupons" && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <form onSubmit={saveCoupon} className="rounded-lg border temple-border bg-white p-6 space-y-3">
            <h2 className="font-serif text-2xl text-maroon">Create / Update Coupon</h2>
            <input required value={couponCode} onChange={(e) => setCouponCode(e.target.value)} placeholder="CODE (e.g. DIWALI20)" className="w-full min-h-[42px] rounded-md border temple-border px-3 uppercase" />
            <input required value={couponDesc} onChange={(e) => setCouponDesc(e.target.value)} placeholder="Short description" className="w-full min-h-[42px] rounded-md border temple-border px-3" />
            <div className="grid grid-cols-3 gap-2">
              <select value={couponType} onChange={(e) => setCouponType(e.target.value as "percent" | "flat_paise")} className="min-h-[42px] rounded-md border temple-border px-2 bg-white">
                <option value="percent">% Off</option>
                <option value="flat_paise">Flat ₹</option>
              </select>
              <input type="number" value={couponValue} onChange={(e) => setCouponValue(e.target.value)} placeholder="Value" className="min-h-[42px] rounded-md border temple-border px-2" />
              <input type="number" value={couponMin} onChange={(e) => setCouponMin(e.target.value)} placeholder="Min ₹" className="min-h-[42px] rounded-md border temple-border px-2" />
            </div>
            <button type="submit" className="min-h-[44px] px-5 rounded-md bg-maroon text-ivory text-sm font-medium">Save Coupon</button>
          </form>

          <div className="rounded-lg border temple-border bg-ivory-soft p-6 space-y-3">
            <h2 className="font-serif text-2xl text-maroon">Active Coupons</h2>
            {coupons.map((c) => (
              <div key={c.code} className="rounded-md bg-white border temple-border p-3 text-sm">
                <p className="font-mono font-semibold text-maroon">{c.code}</p>
                <p className="text-xs text-charcoal-muted mt-0.5">{c.description}</p>
                <p className="text-xs mt-1">
                  {c.discount_type === "percent" ? `${c.value}%` : formatINR(c.value)} off · Min {formatINR(c.min_order_paise)}
                </p>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* AUDIT LOG */}
      {tab === "audit" && overview && (
        <div className="rounded-lg border temple-border bg-white overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="bg-ivory-soft border-b temple-border text-xs uppercase text-charcoal-muted">
              <tr>
                <th className="p-3">Time (IST)</th>
                <th className="p-3">Actor</th>
                <th className="p-3">Action</th>
                <th className="p-3">Entity</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gold/20">
              {overview.recentAudit.map((a) => (
                <tr key={a.id}>
                  <td className="p-3 text-xs text-charcoal-muted whitespace-nowrap">{formatIST(a.created_at)}</td>
                  <td className="p-3">{a.actor_label}</td>
                  <td className="p-3 font-mono text-xs text-maroon">{a.action}</td>
                  <td className="p-3 text-xs">{a.entity_type} #{a.entity_id}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
