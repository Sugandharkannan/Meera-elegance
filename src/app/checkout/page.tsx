"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AlertTriangle, CheckCircle2, Clock, Lock, ShieldCheck } from "lucide-react";
import { formatINR } from "@/lib/money";
import type { OrderRecord, QuoteBreakdown } from "@/lib/types";
import { useStore } from "@/components/StoreProvider";

interface ReservationState {
  order: OrderRecord;
  razorpay: {
    keyId: string;
    orderId: string;
    amountPaise: number;
    currency: string;
    demoPaymentId?: string;
    demoSignature?: string;
  };
}

export default function CheckoutPage() {
  const router = useRouter();
  const { quote: initialQuote, refreshCart, user, notify, trackEvent } = useStore();
  const [quote, setQuote] = useState<QuoteBreakdown | null>(initialQuote);
  const [couponInput, setCouponInput] = useState("");
  const [couponApplied, setCouponApplied] = useState<string | null>(null);

  const [customerName, setCustomerName] = useState(user?.name || "");
  const [email, setEmail] = useState(user?.email || "");
  const [phone, setPhone] = useState(user?.phone || "");
  const [country, setCountry] = useState("India");
  const [pincode, setPincode] = useState("");
  const [city, setCity] = useState("");
  const [stateName, setStateName] = useState("Tamil Nadu");
  const [addressLine1, setAddressLine1] = useState("");
  const [addressLine2, setAddressLine2] = useState("");
  const [notes, setNotes] = useState("");

  const [reserving, setReserving] = useState(false);
  const [paying, setPaying] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [reservation, setReservation] = useState<ReservationState | null>(null);
  const [secondsLeft, setSecondsLeft] = useState<number>(0);
  const idempotencyKeyRef = useRef<string>("");

  useEffect(() => {
    if (!idempotencyKeyRef.current && typeof crypto !== "undefined") {
      idempotencyKeyRef.current = `idem_${crypto.randomUUID()}`;
    }
    trackEvent("begin_checkout");
  }, [trackEvent]);

  useEffect(() => {
    setQuote(initialQuote);
  }, [initialQuote]);

  useEffect(() => {
    if (user) {
      if (!customerName) setCustomerName(user.name);
      if (!email && user.email) setEmail(user.email);
      if (!phone && user.phone) setPhone(user.phone);
    }
  }, [user, customerName, email, phone]);

  // Countdown timer for active 15-minute reservation
  useEffect(() => {
    if (!reservation?.order.reservationExpiresAt) return;
    const target = new Date(reservation.order.reservationExpiresAt).getTime();
    const tick = () => {
      setSecondsLeft(Math.max(0, Math.floor((target - Date.now()) / 1000)));
    };
    tick();
    const id = setInterval(tick, 1000);
    return () => clearInterval(id);
  }, [reservation]);

  const recalcQuote = async (opts?: { coupon?: string | null; country?: string; state?: string }) => {
    const res = await fetch("/api/v1/checkout/quote", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        couponCode: opts?.coupon !== undefined ? opts.coupon : couponApplied,
        country: opts?.country ?? country,
        state: opts?.state ?? stateName,
      }),
    });
    if (res.ok) {
      const d = (await res.json()) as { quote: QuoteBreakdown };
      setQuote(d.quote);
    }
  };

  const handlePincodeBlur = async () => {
    if (country.toLowerCase() !== "india" || pincode.replace(/\D/g, "").length !== 6) return;
    const res = await fetch(`/api/v1/pincode?code=${encodeURIComponent(pincode)}`);
    if (res.ok) {
      const d = (await res.json()) as { city?: string; state?: string };
      if (d.city && !city) setCity(d.city);
      if (d.state) {
        setStateName(d.state);
        void recalcQuote({ state: d.state });
      }
    }
  };

  const applyCoupon = async (e: React.FormEvent) => {
    e.preventDefault();
    setCouponApplied(couponInput.trim().toUpperCase() || null);
    await recalcQuote({ coupon: couponInput.trim().toUpperCase() || null });
    notify("Offer recalculated on server", "info");
  };

  const handleReserve = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setReserving(true);
    try {
      const res = await fetch("/api/v1/checkout/reserve", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          idempotencyKey: idempotencyKeyRef.current || `idem_${Date.now()}`,
          customerName,
          email,
          phone,
          country,
          state: stateName,
          city,
          pincode,
          addressLine1,
          addressLine2,
          couponCode: couponApplied,
          notes,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setErrorMsg(data?.error?.message || "Could not reserve stock. Please try again.");
        return;
      }
      setReservation(data as ReservationState);
      notify("Saree(s) reserved for 15 minutes — complete payment to confirm.", "success");
    } finally {
      setReserving(false);
    }
  };

  const handlePayment = async (simulateFailure = false) => {
    if (!reservation) return;
    setPaying(true);
    setErrorMsg(null);
    try {
      const res = await fetch("/api/v1/payments/verify", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          orderId: reservation.order.id,
          razorpayOrderId: reservation.razorpay.orderId,
          razorpayPaymentId:
            reservation.razorpay.demoPaymentId || `pay_demo_${reservation.order.id}`,
          razorpaySignature:
            reservation.razorpay.demoSignature || "00000000000000000000000000000000",
          simulateFailure,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setErrorMsg(
          data?.error?.message || "Payment failed. Your bag is safe — please retry."
        );
        return;
      }
      await refreshCart();
      notify("Order confirmed! Generating GST invoice…", "success");
      router.push(`/orders/${data.order.orderNumber}`);
    } finally {
      setPaying(false);
    }
  };

  if (!quote || quote.items.length === 0) {
    return (
      <div className="max-w-2xl mx-auto px-4 py-24 text-center">
        <h1 className="font-serif text-4xl text-maroon">Your bag is empty</h1>
        <p className="text-sm text-charcoal-muted mt-2">Add a saree before heading to checkout.</p>
        <Link
          href="/collections/all"
          className="mt-6 min-h-[44px] inline-flex items-center px-6 rounded-md bg-maroon text-ivory text-sm font-medium"
        >
          Shop sarees
        </Link>
      </div>
    );
  }

  if (process.env.NEXT_PUBLIC_PREVIEW_MODE === "true") {
    return (
      <div className="max-w-2xl mx-auto px-4 py-24 text-center">
        <h1 className="font-serif text-4xl text-maroon">Public Preview</h1>
        <p className="text-sm text-charcoal-muted mt-3">
          Checkout and payments are disabled while the store is in preview.
        </p>
        <Link
          href="/collections/all"
          className="mt-6 min-h-[44px] inline-flex items-center px-6 rounded-md bg-maroon text-ivory text-sm font-medium"
        >
          Continue shopping
        </Link>
      </div>
    );
  }

  const mm = String(Math.floor(secondsLeft / 60)).padStart(2, "0");
  const ss = String(secondsLeft % 60).padStart(2, "0");

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-10 sm:py-14">
      <div className="mb-8">
        <p className="text-xs uppercase tracking-[0.25em] text-gold font-medium mb-1">
          Secure One-Page Checkout
        </p>
        <h1 className="font-serif text-4xl sm:text-5xl text-maroon">Complete Your Order</h1>
      </div>

      {errorMsg && (
        <div
          role="alert"
          className="mb-6 rounded-md border border-maroon/40 bg-maroon/10 p-4 flex items-start gap-3 text-sm text-maroon"
        >
          <AlertTriangle className="w-5 h-5 shrink-0 mt-0.5" />
          <div>
            <p className="font-medium">{errorMsg}</p>
            <p className="text-xs mt-1">Your bag remains intact so you can retry without re-adding items.</p>
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* LEFT: Shipping Form OR Active Payment Step */}
        <div className="lg:col-span-7">
          {!reservation ? (
            <form onSubmit={handleReserve} className="space-y-6 rounded-lg border temple-border bg-white p-6">
              <h2 className="font-serif text-2xl sm:text-3xl text-charcoal">Delivery Details</h2>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="sm:col-span-2">
                  <label className="block text-xs font-medium text-charcoal-muted mb-1">Full name *</label>
                  <input
                    required
                    value={customerName}
                    onChange={(e) => setCustomerName(e.target.value)}
                    className="w-full min-h-[44px] rounded-md border temple-border px-3 text-base"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-charcoal-muted mb-1">Email *</label>
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="w-full min-h-[44px] rounded-md border temple-border px-3 text-base"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-charcoal-muted mb-1">Phone / WhatsApp *</label>
                  <input
                    required
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    className="w-full min-h-[44px] rounded-md border temple-border px-3 text-base"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-charcoal-muted mb-1">Country *</label>
                  <select
                    value={country}
                    onChange={(e) => {
                      setCountry(e.target.value);
                      void recalcQuote({ country: e.target.value });
                    }}
                    className="w-full min-h-[44px] rounded-md border temple-border px-3 text-base bg-white"
                  >
                    <option value="India">India (Free shipping)</option>
                    <option value="United States">United States</option>
                    <option value="United Kingdom">United Kingdom</option>
                    <option value="Singapore">Singapore</option>
                    <option value="UAE">UAE</option>
                    <option value="Australia">Australia</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-charcoal-muted mb-1">Pincode / Postal Code *</label>
                  <input
                    required
                    value={pincode}
                    onChange={(e) => setPincode(e.target.value)}
                    onBlur={handlePincodeBlur}
                    placeholder="e.g. 600004"
                    className="w-full min-h-[44px] rounded-md border temple-border px-3 text-base"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-charcoal-muted mb-1">City *</label>
                  <input
                    required
                    value={city}
                    onChange={(e) => setCity(e.target.value)}
                    className="w-full min-h-[44px] rounded-md border temple-border px-3 text-base"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-charcoal-muted mb-1">State / Region *</label>
                  <input
                    required
                    value={stateName}
                    onChange={(e) => setStateName(e.target.value)}
                    onBlur={() => recalcQuote({ state: stateName })}
                    className="w-full min-h-[44px] rounded-md border temple-border px-3 text-base"
                  />
                </div>

                <div className="sm:col-span-2">
                  <label className="block text-xs font-medium text-charcoal-muted mb-1">Address line 1 *</label>
                  <input
                    required
                    value={addressLine1}
                    onChange={(e) => setAddressLine1(e.target.value)}
                    className="w-full min-h-[44px] rounded-md border temple-border px-3 text-base"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="block text-xs font-medium text-charcoal-muted mb-1">Landmark / Apartment (optional)</label>
                  <input
                    value={addressLine2}
                    onChange={(e) => setAddressLine2(e.target.value)}
                    className="w-full min-h-[44px] rounded-md border temple-border px-3 text-base"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="block text-xs font-medium text-charcoal-muted mb-1">Finishing / Delivery Note (optional)</label>
                  <input
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    placeholder="Gift wrap note, urgent ceremony date, etc."
                    className="w-full min-h-[44px] rounded-md border temple-border px-3 text-base"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={reserving || quote.hasStockIssue}
                className="w-full min-h-[52px] rounded-md bg-maroon text-ivory font-medium text-base inline-flex items-center justify-center gap-2 hover:bg-maroon-deep transition-colors disabled:opacity-60"
              >
                <Lock className="w-4 h-4" />
                <span>{reserving ? "Locking stock…" : "Reserve Stock & Continue to Payment"}</span>
              </button>
              <p className="text-xs text-charcoal-muted text-center">
                Clicking reserves your one-of-a-kind saree(s) atomically for 15 minutes so no other buyer can claim them.
              </p>
            </form>
          ) : (
            <div className="rounded-lg border border-gold/60 bg-ivory-soft p-6 space-y-5">
              <div className="flex items-center justify-between gap-3 border-b temple-border pb-4">
                <div>
                  <span className="text-xs uppercase tracking-[0.2em] text-leaf font-semibold flex items-center gap-1.5">
                    <CheckCircle2 className="w-4 h-4" /> Stock Reserved
                  </span>
                  <h2 className="font-serif text-3xl text-maroon mt-1">
                    Order {reservation.order.orderNumber}
                  </h2>
                </div>
                <div className="text-right">
                  <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-maroon text-ivory text-sm font-mono">
                    <Clock className="w-3.5 h-3.5" />
                    {mm}:{ss}
                  </span>
                  <p className="text-[11px] text-charcoal-muted mt-1">Reservation window</p>
                </div>
              </div>

              {secondsLeft === 0 ? (
                <div className="p-4 rounded-md bg-maroon/10 border border-maroon/40 text-maroon text-sm space-y-2">
                  <p className="font-medium">Your reservation expired.</p>
                  <button
                    type="button"
                    onClick={() => {
                      idempotencyKeyRef.current = `idem_${crypto.randomUUID()}`;
                      setReservation(null);
                    }}
                    className="min-h-[40px] px-4 rounded-md bg-maroon text-ivory text-sm font-medium"
                  >
                    Re-check availability &amp; reserve again
                  </button>
                </div>
              ) : (
                <>
                  <div className="rounded-md bg-white border temple-border p-4 text-sm space-y-1">
                    <p className="font-medium text-charcoal">Razorpay Test-Mode Payment Gateway</p>
                    <p className="text-xs text-charcoal-muted">
                      Order Ref: <code>{reservation.razorpay.orderId}</code> · Amount:{" "}
                      <strong>{formatINR(reservation.razorpay.amountPaise)}</strong>
                    </p>
                    <p className="text-xs text-charcoal-muted">
                      Local demo simulates Razorpay HMAC-SHA256 signature verification on the server (no card details are ever stored).
                    </p>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <button
                      type="button"
                      disabled={paying}
                      onClick={() => handlePayment(false)}
                      className="min-h-[50px] rounded-md bg-leaf text-ivory font-medium hover:opacity-95 transition-opacity disabled:opacity-60"
                    >
                      {paying ? "Verifying signature…" : `Pay ${formatINR(reservation.razorpay.amountPaise)} (Test Success)`}
                    </button>
                    <button
                      type="button"
                      disabled={paying}
                      onClick={() => handlePayment(true)}
                      className="min-h-[50px] rounded-md border border-maroon text-maroon font-medium hover:bg-maroon/10 transition-colors disabled:opacity-60"
                    >
                      Simulate Payment Failure
                    </button>
                  </div>
                </>
              )}
            </div>
          )}
        </div>

        {/* RIGHT: Authoritative Server Quote Summary */}
        <div className="lg:col-span-5 space-y-5">
          <div className="rounded-lg border temple-border bg-ivory-soft p-6 space-y-4">
            <h2 className="font-serif text-2xl sm:text-3xl text-maroon">Order Breakdown</h2>

            <div className="space-y-3 border-b temple-border pb-4">
              {quote.items.map((it) => (
                <div key={it.id} className="flex gap-3 text-sm">
                  <img
                    src={it.imageUrl}
                    alt={it.name}
                    className="w-12 h-15 rounded object-cover border temple-border"
                  />
                  <div className="flex-1 min-w-0">
                    <p className="font-medium text-charcoal truncate">{it.name}</p>
                    <p className="text-xs text-charcoal-muted">Qty {it.qty} · {it.sku}</p>
                  </div>
                  <span className="font-medium shrink-0">{formatINR(it.lineTotalPaise)}</span>
                </div>
              ))}
            </div>

            {/* Coupon Input */}
            <form onSubmit={applyCoupon} className="flex gap-2">
              <input
                value={couponInput}
                onChange={(e) => setCouponInput(e.target.value)}
                placeholder="Coupon (try FIRSTLOOM or FESTIVE18)"
                className="flex-1 min-h-[42px] rounded-md border temple-border bg-white px-3 text-sm uppercase"
              />
              <button
                type="submit"
                className="min-h-[42px] px-4 rounded-md border border-maroon text-maroon text-sm font-medium hover:bg-maroon hover:text-ivory transition-colors"
              >
                Apply
              </button>
            </form>
            <p className="text-xs text-charcoal-muted">{quote.discountMessage}</p>

            <dl className="space-y-2 text-sm pt-2 border-t temple-border">
              <div className="flex justify-between">
                <dt className="text-charcoal-muted">Subtotal</dt>
                <dd>{formatINR(quote.subtotalPaise)}</dd>
              </div>
              {quote.addonsTotalPaise > 0 && (
                <div className="flex justify-between">
                  <dt className="text-charcoal-muted">Finishing services</dt>
                  <dd>{formatINR(quote.addonsTotalPaise)}</dd>
                </div>
              )}
              {quote.tierDiscountPaise > 0 && (
                <div className="flex justify-between text-leaf">
                  <dt>Tiered offer ({quote.tierOfferPercent}%)</dt>
                  <dd>−{formatINR(quote.tierDiscountPaise)}</dd>
                </div>
              )}
              {quote.couponDiscountPaise > 0 && (
                <div className="flex justify-between text-leaf">
                  <dt>Coupon ({quote.couponCode})</dt>
                  <dd>−{formatINR(quote.couponDiscountPaise)}</dd>
                </div>
              )}
              <div className="flex justify-between">
                <dt className="text-charcoal-muted">{quote.shippingLabel}</dt>
                <dd className={quote.shippingPaise === 0 ? "text-leaf font-medium" : ""}>
                  {quote.shippingPaise === 0 ? "Free" : formatINR(quote.shippingPaise)}
                </dd>
              </div>
              <div className="flex justify-between text-xs text-charcoal-muted">
                <dt>GST included ({quote.gstRatePercent}%)</dt>
                <dd>
                  {quote.igstPaise > 0
                    ? `IGST ${formatINR(quote.igstPaise)}`
                    : `CGST ${formatINR(quote.cgstPaise)} + SGST ${formatINR(quote.sgstPaise)}`}
                </dd>
              </div>
              <div className="flex justify-between text-lg font-semibold text-charcoal pt-3 border-t temple-border">
                <dt>Total Payable</dt>
                <dd>{formatINR(quote.grandTotalPaise)}</dd>
              </div>
            </dl>

            <div className="flex items-center gap-2 text-xs text-charcoal-muted pt-1">
              <ShieldCheck className="w-4 h-4 text-leaf shrink-0" />
              <span>Prices, discounts, tax &amp; shipping calculated strictly by the server.</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
