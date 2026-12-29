import crypto from "node:crypto";
import { NextResponse } from "next/server";
import { RESERVATION_TTL_MINUTES } from "@/lib/config";
import {
  createRazorpayOrderSignature,
  getCurrentUser,
  getOrCreateCartId,
} from "@/lib/auth";
import {
  generateOrderNumber,
  getDb,
  getOrderById,
  releaseExpiredReservations,
} from "@/lib/db";
import { buildServerQuote, getCartItemsForCartId } from "@/lib/pricing";
import { checkoutReserveSchema } from "@/lib/validation";

/**
 * Atomic checkout reservation (Section 10):
 * 1. Sweeps expired reservations.
 * 2. Checks idempotency_key so retries return the same pending order safely.
 * 3. Inside BEGIN IMMEDIATE (exclusive SQLite write lock; SELECT ... FOR UPDATE in Postgres),
 *    rechecks available stock (stock_qty - reserved_qty >= qty) and increments reserved_qty.
 * 4. Creates order as `pending_payment` with 15-minute reservation TTL + Razorpay order id.
 */
export async function POST(req: Request) {
  if (process.env.NEXT_PUBLIC_PREVIEW_MODE === "true") {
    return NextResponse.json(
      { error: { code: "PREVIEW_MODE", message: "Checkout is disabled in this public preview." } },
      { status: 503 }
    );
  }

  try {
    const body = await req.json();
    const parsed = checkoutReserveSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: { code: "INVALID_INPUT", message: parsed.error.issues[0]?.message || "Please check shipping details." } },
        { status: 400 }
      );
    }

    releaseExpiredReservations();
    const db = getDb();

    // Idempotency check
    const existingOrder = db
      .prepare("SELECT id FROM orders WHERE idempotency_key = ?")
      .get(parsed.data.idempotencyKey) as { id: number } | undefined;
    if (existingOrder) {
      const order = getOrderById(existingOrder.id);
      if (order) {
        return NextResponse.json({
          order,
          razorpay: {
            keyId: process.env.RAZORPAY_KEY_ID || "rzp_test_placeholder",
            orderId: order.razorpayOrderId,
            amountPaise: order.grandTotalPaise,
            currency: order.currency,
            demoSignatureHint:
              process.env.NODE_ENV === "production"
                ? undefined
                : createRazorpayOrderSignature(order.razorpayOrderId || "", `pay_demo_${order.id}`),
          },
          idempotentReplay: true,
        });
      }
    }

    const user = await getCurrentUser();
    const cartId = await getOrCreateCartId();
    const cartItems = getCartItemsForCartId(cartId);
    if (cartItems.length === 0) {
      return NextResponse.json(
        { error: { code: "EMPTY_CART", message: "Your bag is empty." } },
        { status: 400 }
      );
    }

    const quote = buildServerQuote(cartItems, {
      couponCode: parsed.data.couponCode,
      country: parsed.data.country,
      state: parsed.data.state,
    });

    const now = new Date();
    const nowIso = now.toISOString();
    const expiresIso = new Date(now.getTime() + RESERVATION_TTL_MINUTES * 60 * 1000).toISOString();
    const orderNumber = generateOrderNumber();
    const razorpayOrderId = `order_mr_${crypto.randomBytes(6).toString("hex")}`;
    const effectiveDiscountPaise = quote.tierDiscountPaise + quote.couponDiscountPaise;

    let createdOrderId = 0;

    db.exec("BEGIN IMMEDIATE");
    try {
      // Lock & recheck inventory for every single line item
      for (const item of quote.items) {
        const inv = db
          .prepare("SELECT stock_qty, reserved_qty FROM inventory WHERE product_id = ?")
          .get(item.productId) as { stock_qty: number; reserved_qty: number } | undefined;

        const available = inv ? inv.stock_qty - inv.reserved_qty : 0;
        if (!inv || available < item.qty) {
          db.exec("ROLLBACK");
          return NextResponse.json(
            {
              error: {
                code: "STOCK_CONFLICT",
                message:
                  available <= 0
                    ? `Sorry, "${item.name}" was just reserved or sold to another shopper.`
                    : `Only ${available} piece(s) left for "${item.name}".`,
              },
            },
            { status: 409 }
          );
        }
      }

      const insertOrder = db
        .prepare(
          `INSERT INTO orders (
            order_number, idempotency_key, user_id, guest_email, guest_phone, customer_name, status,
            country, state, city, pincode, address_line1, address_line2,
            subtotal_paise, addons_total_paise, discount_paise, coupon_code,
            shipping_paise, tax_paise, grand_total_paise, currency,
            razorpay_order_id, reservation_expires_at, notes, created_at, updated_at
          ) VALUES (?, ?, ?, ?, ?, ?, 'pending_payment', ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'INR', ?, ?, ?, ?, ?)`
        )
        .run(
          orderNumber,
          parsed.data.idempotencyKey,
          user?.id ?? null,
          parsed.data.email.toLowerCase(),
          parsed.data.phone,
          parsed.data.customerName,
          parsed.data.country,
          parsed.data.state,
          parsed.data.city,
          parsed.data.pincode,
          parsed.data.addressLine1,
          parsed.data.addressLine2 || "",
          quote.subtotalPaise,
          quote.addonsTotalPaise,
          effectiveDiscountPaise,
          quote.couponCode,
          quote.shippingPaise,
          quote.totalTaxPaise,
          quote.grandTotalPaise,
          razorpayOrderId,
          expiresIso,
          parsed.data.notes || "",
          nowIso,
          nowIso
        );

      createdOrderId = Number(insertOrder.lastInsertRowid);

      const insertItem = db.prepare(
        `INSERT INTO order_items (
          order_id, product_id, sku, name_snapshot, unit_price_paise, qty,
          addons_json, addons_paise, tax_rate_percent, hsn_code, image_url, line_total_paise
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
      );
      const updInv = db.prepare(
        "UPDATE inventory SET reserved_qty = reserved_qty + ?, updated_at = ? WHERE product_id = ?"
      );
      const insRes = db.prepare(
        "INSERT INTO stock_reservations (order_id, product_id, qty, status, expires_at, created_at) VALUES (?, ?, ?, 'active', ?, ?)"
      );
      const insMove = db.prepare(
        "INSERT INTO stock_movements (product_id, delta_qty, reason, ref_order_id, actor, created_at) VALUES (?, ?, 'checkout_reserve', ?, ?, ?)"
      );

      for (const item of quote.items) {
        insertItem.run(
          createdOrderId,
          item.productId,
          item.sku,
          item.name,
          item.unitPricePaise,
          item.qty,
          JSON.stringify(item.addons || {}),
          item.addonsPaise,
          quote.gstRatePercent,
          "5007",
          item.imageUrl,
          item.lineTotalPaise
        );
        updInv.run(item.qty, nowIso, item.productId);
        insRes.run(createdOrderId, item.productId, item.qty, expiresIso, nowIso);
        insMove.run(item.productId, -item.qty, createdOrderId, parsed.data.email.toLowerCase(), nowIso);
      }

      db.exec("COMMIT");
    } catch (txErr) {
      db.exec("ROLLBACK");
      throw txErr;
    }

    const order = getOrderById(createdOrderId)!;
    const demoPayId = `pay_demo_${order.id}`;

    return NextResponse.json({
      order,
      quote,
      razorpay: {
        keyId: process.env.RAZORPAY_KEY_ID || "rzp_test_placeholder",
        orderId: order.razorpayOrderId,
        amountPaise: order.grandTotalPaise,
        currency: order.currency,
        demoPaymentId: process.env.NODE_ENV === "production" ? undefined : demoPayId,
        demoSignature:
          process.env.NODE_ENV === "production"
            ? undefined
            : createRazorpayOrderSignature(order.razorpayOrderId || "", demoPayId),
      },
    });
  } catch (err) {
    return NextResponse.json(
      { error: { code: "RESERVE_FAILED", message: "Could not reserve stock right now. Please retry." }, detail: String(err) },
      { status: 500 }
    );
  }
}
