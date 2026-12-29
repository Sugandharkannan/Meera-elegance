import { ADDON_PRICES_PAISE } from "./config";
import { getDb, getProductById, getStoreSettings, parseAddons } from "./db";
import { effectivePricePaise } from "./money";
import type { AddonSelection, CartItemView, QuoteBreakdown } from "./types";

export function calculateAddonUnitPaise(addons: AddonSelection): number {
  let total = 0;
  if (addons.fallAndPico) total += ADDON_PRICES_PAISE.fallAndPico;
  if (addons.blouseStitching) total += ADDON_PRICES_PAISE.blouseStitching;
  if (addons.dyeing) total += ADDON_PRICES_PAISE.dyeing;
  return total;
}

export function getCartItemsForCartId(cartId: string): CartItemView[] {
  const db = getDb();
  const rows = db
    .prepare(
      "SELECT id, product_id, qty, addons_json FROM cart_items WHERE cart_id = ? ORDER BY id ASC"
    )
    .all(cartId) as Array<{ id: number; product_id: number; qty: number; addons_json: string }>;

  const views: CartItemView[] = [];
  for (const r of rows) {
    const product = getProductById(Number(r.product_id));
    if (!product || !product.published) continue;
    const addons = parseAddons(r.addons_json);
    const unitPricePaise = effectivePricePaise(product.pricePaise, product.salePricePaise);
    const addonsPaise = calculateAddonUnitPaise(addons);
    const qty = Number(r.qty);
    views.push({
      id: Number(r.id),
      productId: product.id,
      slug: product.slug,
      sku: product.sku,
      name: product.name,
      fabric: product.fabric,
      colour: product.colour,
      imageUrl: product.images[0]?.url || "/media/saree-maroon.jpg",
      unitPricePaise,
      qty,
      availableQty: product.availableQty,
      addons,
      addonsPaise,
      lineTotalPaise: (unitPricePaise + addonsPaise) * qty,
      madeToOrder: product.madeToOrder,
      dispatchEstimate: addons.dyeing
        ? `${product.dispatchEstimate} (+ 3–5 days for dyeing)`
        : product.dispatchEstimate,
    });
  }
  return views;
}

/**
 * Authoritative server-side pricing calculation.
 * Never trusts browser-sent prices, discounts, tax, or shipping totals.
 */
export function buildServerQuote(
  items: CartItemView[],
  options?: {
    couponCode?: string | null;
    country?: string;
    state?: string;
  }
): QuoteBreakdown {
  const settings = getStoreSettings();
  const db = getDb();

  let totalSareeQty = 0;
  let subtotalPaise = 0;
  let addonsTotalPaise = 0;
  let weightGrams = 0;
  const stockIssues: string[] = [];

  for (const it of items) {
    const product = getProductById(it.productId);
    totalSareeQty += it.qty;
    subtotalPaise += it.unitPricePaise * it.qty;
    addonsTotalPaise += it.addonsPaise * it.qty;
    weightGrams += (product?.weightGrams ?? 650) * it.qty;

    if (!product) {
      stockIssues.push(`${it.name} is no longer available.`);
    } else if (product.availableQty < it.qty) {
      stockIssues.push(
        product.availableQty === 0
          ? `${it.name} is currently sold out.`
          : `Only ${product.availableQty} piece(s) left for ${it.name}.`
      );
    }
  }

  // Tiered offer rules (default: 10% for 1-2, 12% for 3-4, 15% for 5+)
  let tierOfferPercent = 0;
  if (totalSareeQty >= settings.offers.tier3MinQty) {
    tierOfferPercent = settings.offers.tier3Percent;
  } else if (totalSareeQty >= settings.offers.tier2MinQty) {
    tierOfferPercent = settings.offers.tier2Percent;
  } else if (totalSareeQty >= settings.offers.tier1MinQty) {
    tierOfferPercent = settings.offers.tier1Percent;
  }

  const tierDiscountPaise = Math.round((subtotalPaise * tierOfferPercent) / 100);
  const tierOfferLabel =
    tierOfferPercent > 0 ? `Festive Loom Offer (${tierOfferPercent}% off sarees)` : null;

  let offerProgressMessage = "";
  if (totalSareeQty === 0) {
    offerProgressMessage = `Add 1 saree to unlock ${settings.offers.tier1Percent}% off`;
  } else if (totalSareeQty < settings.offers.tier2MinQty) {
    const need = settings.offers.tier2MinQty - totalSareeQty;
    offerProgressMessage = `You have ${settings.offers.tier1Percent}% off — add ${need} more saree${need > 1 ? "s" : ""} for ${settings.offers.tier2Percent}% off`;
  } else if (totalSareeQty < settings.offers.tier3MinQty) {
    const need = settings.offers.tier3MinQty - totalSareeQty;
    offerProgressMessage = `You have ${settings.offers.tier2Percent}% off — add ${need} more saree${need > 1 ? "s" : ""} for ${settings.offers.tier3Percent}% off`;
  } else {
    offerProgressMessage = `Highest tier unlocked: ${settings.offers.tier3Percent}% off your sarees`;
  }

  // Coupon evaluation
  let couponCode: string | null = null;
  let couponDiscountPaise = 0;
  let discountMessage = tierOfferLabel || "No discount applied";

  const rawCoupon = options?.couponCode?.trim().toUpperCase();
  if (rawCoupon && totalSareeQty > 0) {
    const row = db
      .prepare("SELECT code, description, discount_type, value, min_order_paise, active, expires_at FROM coupons WHERE code = ?")
      .get(rawCoupon) as
      | {
          code: string;
          description: string;
          discount_type: string;
          value: number;
          min_order_paise: number;
          active: number;
          expires_at: string | null;
        }
      | undefined;

    const expired = row?.expires_at ? new Date(row.expires_at).getTime() < Date.now() : false;
    if (!row || !row.active || expired) {
      discountMessage = `Coupon "${rawCoupon}" is invalid or expired. ${tierOfferLabel || ""}`.trim();
    } else if (subtotalPaise < row.min_order_paise) {
      discountMessage = `Coupon "${rawCoupon}" needs ₹${Math.round(row.min_order_paise / 100)} subtotal. ${tierOfferLabel || ""}`.trim();
    } else {
      const candidate =
        row.discount_type === "percent"
          ? Math.round((subtotalPaise * row.value) / 100)
          : Math.min(row.value, subtotalPaise);

      if (settings.offers.couponsStackWithOffers) {
        couponCode = row.code;
        couponDiscountPaise = candidate;
        discountMessage = `Tiered ${tierOfferPercent}% + coupon ${row.code} stacked`;
      } else if (candidate > tierDiscountPaise) {
        couponCode = row.code;
        couponDiscountPaise = candidate;
        discountMessage = `Coupon ${row.code} applied (replaces tiered offer because it saves more)`;
      } else {
        discountMessage = `Your ${tierOfferPercent}% tiered offer saves more than ${row.code} (non-stacking)`;
      }
    }
  }

  const effectiveDiscountPaise = settings.offers.couponsStackWithOffers
    ? Math.min(subtotalPaise, tierDiscountPaise + couponDiscountPaise)
    : Math.max(tierDiscountPaise, couponDiscountPaise);

  const appliedTierDiscount =
    !settings.offers.couponsStackWithOffers && couponDiscountPaise > tierDiscountPaise
      ? 0
      : tierDiscountPaise;

  // Shipping
  const country = (options?.country || "India").trim();
  const isIndia = country.toLowerCase() === "india" || country.toLowerCase() === "in";
  let shippingPaise = 0;
  let shippingLabel = "Free shipping across India";
  if (totalSareeQty === 0) {
    shippingPaise = 0;
    shippingLabel = "Calculated at checkout";
  } else if (isIndia) {
    shippingPaise = settings.shipping.indiaFreeShipping ? 0 : settings.shipping.indiaFlatPaise;
    shippingLabel =
      shippingPaise === 0 ? "Free insured shipping (India)" : `India shipping`;
  } else {
    const extraKg = Math.max(0, Math.ceil((weightGrams - 1000) / 1000));
    shippingPaise =
      settings.shipping.internationalBasePaise + extraKg * settings.shipping.internationalPerKgPaise;
    shippingLabel = `International tracked (${country})`;
  }

  const taxableGrossPaise = Math.max(0, subtotalPaise - effectiveDiscountPaise + addonsTotalPaise);
  const gstRatePercent = settings.gstRatePercent;
  // Prices are GST-inclusive in India: extract taxable base & tax cleanly
  const taxableValuePaise = Math.round((taxableGrossPaise * 100) / (100 + gstRatePercent));
  const totalTaxPaise = taxableGrossPaise - taxableValuePaise;

  const isTamilNadu = (options?.state || "Tamil Nadu").trim().toLowerCase() === "tamil nadu";
  const cgstPaise = isIndia && isTamilNadu ? Math.floor(totalTaxPaise / 2) : 0;
  const sgstPaise = isIndia && isTamilNadu ? totalTaxPaise - cgstPaise : 0;
  const igstPaise = isIndia && isTamilNadu ? 0 : totalTaxPaise;

  const grandTotalPaise = taxableGrossPaise + shippingPaise;

  return {
    items,
    totalSareeQty,
    subtotalPaise,
    addonsTotalPaise,
    tierOfferPercent,
    tierOfferLabel,
    tierDiscountPaise: appliedTierDiscount,
    couponCode,
    couponDiscountPaise,
    discountMessage,
    offerProgressMessage,
    shippingPaise,
    shippingLabel,
    taxableValuePaise,
    gstRatePercent,
    cgstPaise,
    sgstPaise,
    igstPaise,
    totalTaxPaise,
    grandTotalPaise,
    weightGrams,
    hasStockIssue: stockIssues.length > 0,
    stockIssues,
  };
}
