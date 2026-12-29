"use client";

import React, { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import { CheckCircle2, Printer, RotateCcw, Truck } from "lucide-react";
import type { OrderRecord } from "@/lib/types";
import { formatINR, formatIST } from "@/lib/money";
import { useStore } from "@/components/StoreProvider";

const STAGES = ["paid", "processing", "finishing", "packed", "shipped", "delivered"];

export default function OrderDetailPage() {
  const params = useParams<{ id: string }>();
  const { settings, notify } = useStore();
  const [order, setOrder] = useState<OrderRecord | null>(null);
  const [loading, setLoading] = useState(true);
  const [returnReason, setReturnReason] = useState<"damaged" | "defective" | "wrong_item">("damaged");
  const [returnDesc, setReturnDesc] = useState("");
  const [returnSent, setReturnSent] = useState(false);

  useEffect(() => {
    fetch(`/api/v1/orders/${encodeURIComponent(params.id)}`, { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : null))
      .then((d: { order?: OrderRecord } | null) => setOrder(d?.order || null))
      .finally(() => setLoading(false));
  }, [params.id]);

  const submitReturn = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!order) return;
    const res = await fetch(`/api/v1/orders/${order.orderNumber}/returns`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ reason: returnReason, description: returnDesc }),
    });
    const data = await res.json();
    if (!res.ok) {
      notify(data?.error?.message || "Could not submit return request", "error");
      return;
    }
    setReturnSent(true);
    notify("Return request submitted", "success");
    setOrder({ ...order, status: "return_requested" });
  };

  if (loading) {
    return <div className="max-w-4xl mx-auto px-4 py-16 animate-pulse h-64 bg-ivory-soft rounded mt-8" />;
  }

  if (!order) {
    return (
      <div className="max-w-2xl mx-auto px-4 py-24 text-center">
        <h1 className="font-serif text-4xl text-maroon">Order not found</h1>
        <Link href="/orders" className="mt-6 inline-block text-maroon hover:underline">
          Look up another order
        </Link>
      </div>
    );
  }

  const stageIdx = STAGES.indexOf(order.status);

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 py-10 sm:py-14 space-y-8">
      <div className="flex flex-wrap items-start justify-between gap-4 border-b temple-border pb-6">
        <div>
          <span className="inline-flex items-center gap-1.5 text-xs uppercase tracking-[0.22em] text-leaf font-semibold">
            <CheckCircle2 className="w-4 h-4" />
            Status: {order.status.replace(/_/g, " ")}
          </span>
          <h1 className="font-serif text-4xl sm:text-5xl text-maroon mt-1">
            Order {order.orderNumber}
          </h1>
          <p className="text-sm text-charcoal-muted mt-1">
            Placed {formatIST(order.createdAt)} · Tax Invoice (GSTIN: {settings.gstin})
          </p>
        </div>

        <button
          type="button"
          onClick={() => window.print()}
          className="no-print min-h-[44px] px-4 rounded-md border border-gold/60 bg-white text-maroon text-sm font-medium inline-flex items-center gap-2 hover:bg-ivory-soft"
        >
          <Printer className="w-4 h-4" />
          Print GST Invoice
        </button>
      </div>

      {/* Progress Timeline */}
      {stageIdx >= 0 && (
        <div className="no-print grid grid-cols-3 sm:grid-cols-6 gap-2 text-center">
          {STAGES.map((stage, i) => {
            const done = i <= stageIdx;
            return (
              <div
                key={stage}
                className={`rounded-md py-2.5 px-2 text-xs font-medium capitalize border ${
                  done
                    ? "bg-maroon text-ivory border-maroon"
                    : "bg-ivory-soft text-charcoal-muted temple-border"
                }`}
              >
                {stage}
              </div>
            );
          })}
        </div>
      )}

      {order.trackingNumber && (
        <div className="rounded-md border border-leaf/40 bg-leaf/10 p-4 flex items-center gap-3 text-sm text-leaf">
          <Truck className="w-5 h-5 shrink-0" />
          <span>
            Dispatched via <strong>{order.courierName || "Shiprocket Express"}</strong> · AWB:{" "}
            <strong>{order.trackingNumber}</strong>
          </span>
        </div>
      )}

      {/* Printable Invoice Body */}
      <div className="rounded-lg border temple-border bg-white p-6 space-y-6">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 text-sm border-b temple-border pb-5">
          <div>
            <p className="text-xs uppercase tracking-wider text-charcoal-muted mb-1">Sold By</p>
            <p className="font-serif text-xl text-maroon font-semibold">{settings.brandName}</p>
            <p className="text-charcoal-muted">{settings.cityAndAddress}</p>
            <p className="text-xs text-charcoal-muted mt-1">GSTIN: {settings.gstin}</p>
          </div>
          <div>
            <p className="text-xs uppercase tracking-wider text-charcoal-muted mb-1">Ship To</p>
            <p className="font-medium text-charcoal">{order.customerName}</p>
            <p className="text-charcoal-muted">{order.addressLine1}</p>
            {order.addressLine2 && <p className="text-charcoal-muted">{order.addressLine2}</p>}
            <p className="text-charcoal-muted">
              {order.city}, {order.state} {order.pincode}, {order.country}
            </p>
            <p className="text-xs text-charcoal-muted mt-1">
              {order.guestPhone} · {order.guestEmail}
            </p>
          </div>
        </div>

        <div className="divide-y divide-gold/25">
          {order.items.map((it) => (
            <div key={it.id} className="py-3 flex items-center justify-between gap-4 text-sm">
              <div className="flex items-center gap-3">
                <img src={it.imageUrl} alt={it.nameSnapshot} className="w-12 h-15 rounded object-cover border temple-border" />
                <div>
                  <p className="font-medium text-charcoal">{it.nameSnapshot}</p>
                  <p className="text-xs text-charcoal-muted">
                    SKU {it.sku} · HSN {it.hsnCode} · Qty {it.qty} · GST {it.taxRatePercent}%
                  </p>
                </div>
              </div>
              <span className="font-medium">{formatINR(it.lineTotalPaise)}</span>
            </div>
          ))}
        </div>

        <dl className="border-t temple-border pt-4 space-y-1.5 text-sm max-w-xs ml-auto">
          <div className="flex justify-between"><dt className="text-charcoal-muted">Subtotal</dt><dd>{formatINR(order.subtotalPaise)}</dd></div>
          {order.addonsTotalPaise > 0 && (
            <div className="flex justify-between"><dt className="text-charcoal-muted">Finishing</dt><dd>{formatINR(order.addonsTotalPaise)}</dd></div>
          )}
          {order.discountPaise > 0 && (
            <div className="flex justify-between text-leaf"><dt>Discount</dt><dd>−{formatINR(order.discountPaise)}</dd></div>
          )}
          <div className="flex justify-between"><dt className="text-charcoal-muted">Shipping</dt><dd>{order.shippingPaise === 0 ? "Free" : formatINR(order.shippingPaise)}</dd></div>
          <div className="flex justify-between text-xs text-charcoal-muted"><dt>GST included</dt><dd>{formatINR(order.taxPaise)}</dd></div>
          <div className="flex justify-between text-base font-semibold pt-2 border-t temple-border"><dt>Total Paid</dt><dd>{formatINR(order.grandTotalPaise)}</dd></div>
        </dl>
      </div>

      {/* Return / Exchange Request (damaged, defective or wrong items only) */}
      {["delivered", "shipped", "paid", "processing", "packed"].includes(order.status) && !returnSent && (
        <form onSubmit={submitReturn} className="no-print rounded-lg border temple-border bg-ivory-soft p-6 space-y-4">
          <h2 className="font-serif text-2xl text-maroon flex items-center gap-2">
            <RotateCcw className="w-5 h-5" /> Request Return or Exchange
          </h2>
          <p className="text-xs text-charcoal-muted">
            Accepted strictly for damaged, defective or wrong items within {settings.returnWindow}. Keep unboxing video/photos ready.
          </p>
          <select
            value={returnReason}
            onChange={(e) => setReturnReason(e.target.value as "damaged" | "defective" | "wrong_item")}
            className="w-full min-h-[44px] rounded-md border temple-border bg-white px-3 text-sm"
          >
            <option value="damaged">Damaged in transit</option>
            <option value="defective">Weave / manufacturing defect</option>
            <option value="wrong_item">Wrong saree received</option>
          </select>
          <textarea
            required
            minLength={10}
            rows={3}
            value={returnDesc}
            onChange={(e) => setReturnDesc(e.target.value)}
            placeholder="Describe the issue and share a link to your unboxing video or photos if available…"
            className="w-full rounded-md border temple-border bg-white p-3 text-sm"
          />
          <button
            type="submit"
            className="min-h-[44px] px-6 rounded-md bg-maroon text-ivory text-sm font-medium"
          >
            Submit Return Request
          </button>
        </form>
      )}
    </div>
  );
}
