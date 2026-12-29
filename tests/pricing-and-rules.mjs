/**
 * Pricing & Business Rules Verification (Section 8)
 * Verifies tiered offers (10% / 12% / 15%), coupon non-stacking,
 * integer paise arithmetic, India free shipping, international weight shipping,
 * and GST inclusive extraction.
 */
import assert from "node:assert/strict";

function calcQuote({ qty, unitPaise, coupon = null, country = "India", state = "Tamil Nadu", weightGrams = 650, stack = false }) {
  const subtotal = qty * unitPaise;
  const tierPct = qty >= 5 ? 15 : qty >= 3 ? 12 : qty >= 1 ? 10 : 0;
  const tierDisc = Math.round((subtotal * tierPct) / 100);

  let couponDisc = 0;
  if (coupon === "FIRSTLOOM" && subtotal >= 600000) couponDisc = 75000;
  if (coupon === "FESTIVE18" && subtotal >= 1500000) couponDisc = Math.round((subtotal * 18) / 100);

  const effectiveDisc = stack ? Math.min(subtotal, tierDisc + couponDisc) : Math.max(tierDisc, couponDisc);
  const isIndia = country.toLowerCase() === "india";
  const extraKg = Math.max(0, Math.ceil((weightGrams * qty - 1000) / 1000));
  const shipping = isIndia ? 0 : 220000 + extraKg * 95000;
  const gross = subtotal - effectiveDisc;
  const taxable = Math.round((gross * 100) / 105);
  const tax = gross - taxable;
  const cgst = isIndia && state === "Tamil Nadu" ? Math.floor(tax / 2) : 0;
  const sgst = isIndia && state === "Tamil Nadu" ? tax - cgst : 0;
  const igst = isIndia && state === "Tamil Nadu" ? 0 : tax;

  return { subtotal, tierPct, tierDisc, couponDisc, effectiveDisc, shipping, tax, cgst, sgst, igst, grandTotal: gross + shipping };
}

// 1-2 sarees -> 10%
const q1 = calcQuote({ qty: 1, unitPaise: 1000000 });
assert.equal(q1.tierPct, 10);
assert.equal(q1.tierDisc, 100000);
assert.equal(q1.shipping, 0);
assert.equal(q1.grandTotal, 900000);
assert.equal(q1.cgst + q1.sgst, q1.tax);

// 3-4 sarees -> 12%
const q3 = calcQuote({ qty: 3, unitPaise: 1000000 });
assert.equal(q3.tierPct, 12);
assert.equal(q3.tierDisc, 360000);

// 5+ sarees -> 15%
const q5 = calcQuote({ qty: 5, unitPaise: 1000000 });
assert.equal(q5.tierPct, 15);
assert.equal(q5.tierDisc, 750000);

// Non-stacking coupon: FESTIVE18 (18%) beats 10% tier -> uses 18% only
const qC = calcQuote({ qty: 2, unitPaise: 1000000, coupon: "FESTIVE18" });
assert.equal(qC.effectiveDisc, 360000); // 18% of ₹20,000 = ₹3,600 (NOT 28%!)

// Non-stacking coupon: FIRSTLOOM (₹750) loses to 10% of ₹10,000 (₹1,000)
const qL = calcQuote({ qty: 1, unitPaise: 1000000, coupon: "FIRSTLOOM" });
assert.equal(qL.effectiveDisc, 100000);

// International weight-based shipping & IGST
const qIntl = calcQuote({ qty: 3, unitPaise: 1000000, country: "United States", weightGrams: 700 });
// 2100g -> extraKg = ceil((2100 - 1000)/1000) = 2 -> 2200 + 2*950 = 4100 INR = 410000 paise
assert.equal(qIntl.shipping, 410000);
assert.equal(qIntl.igst, qIntl.tax);
assert.equal(qIntl.cgst, 0);

console.log("PASS: All tiered offer, coupon non-stacking, GST & shipping rules verified.");
