import { NextResponse } from "next/server";
import { getOrCreateCartId, verifyRazorpaySignature } from "@/lib/auth";
import { getDb, getOrderById, logAudit } from "@/lib/db";
import { paymentVerifySchema } from "@/lib/validation";

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const parsed = paymentVerifySchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: { code: "INVALID_INPUT", message: "Invalid payment verification payload." } },
        { status: 400 }
      );
    }

    const db = getDb();
    const order = getOrderById(parsed.data.orderId);
    if (!order) {
      return NextResponse.json({ error: { code: "NOT_FOUND", message: "Order not found." } }, { status: 404 });
    }

    // Simulated payment failure path (keeps cart intact!)
    if (parsed.data.simulateFailure) {
      db.prepare("INSERT INTO analytics_events (event_name, meta_json, created_at) VALUES (?, ?, ?)").run(
        "payment_failed",
        JSON.stringify({ orderNumber: order.orderNumber }),
        new Date().toISOString()
      );
      return NextResponse.json(
        {
          error: {
            code: "PAYMENT_FAILED",
            message: "Payment failed. Your bag is safe — please retry before your reservation expires.",
          },
        },
        { status: 402 }
      );
    }

    if (order.status === "paid" || order.status === "processing" || order.status === "shipped" || order.status === "delivered") {
      return NextResponse.json({ ok: true, order, alreadyPaid: true });
    }

    if (order.razorpayOrderId !== parsed.data.razorpayOrderId) {
      return NextResponse.json(
        { error: { code: "ORDER_MISMATCH", message: "Payment order ID mismatch." } },
        { status: 400 }
      );
    }

    const validSig = verifyRazorpaySignature(
      parsed.data.razorpayOrderId,
      parsed.data.razorpayPaymentId,
      parsed.data.razorpaySignature
    );
    if (!validSig) {
      return NextResponse.json(
        { error: { code: "INVALID_SIGNATURE", message: "Payment signature verification failed." } },
        { status: 400 }
      );
    }

    const now = new Date().toISOString();
    const cartId = await getOrCreateCartId();

    db.exec("BEGIN IMMEDIATE");
    try {
      // Check if reservation already expired & stock gone (Section 10 step 6!)
      const activeRes = db
        .prepare("SELECT id, product_id, qty FROM stock_reservations WHERE order_id = ? AND status = 'active'")
        .all(order.id) as Array<{ id: number; product_id: number; qty: number }>;

      if (activeRes.length === 0) {
        // Payment arrived after reservation expired — verify if stock still available
        let canFulfil = true;
        for (const it of order.items) {
          const inv = db
            .prepare("SELECT stock_qty, reserved_qty FROM inventory WHERE product_id = ?")
            .get(it.productId) as { stock_qty: number; reserved_qty: number } | undefined;
          if (!inv || inv.stock_qty - inv.reserved_qty < it.qty) {
            canFulfil = false;
            break;
          }
        }

        if (!canFulfil) {
          db.prepare(
            "UPDATE orders SET status = 'stock_conflict_refund', razorpay_payment_id = ?, notes = COALESCE(notes || ' | ', '') || 'Late payment after stock sold out — auto-flagged for refund', updated_at = ? WHERE id = ?"
          ).run(parsed.data.razorpayPaymentId, now, order.id);
          db.prepare(
            "INSERT OR IGNORE INTO payments (order_id, provider, provider_order_id, provider_payment_id, amount_paise, currency, status, created_at) VALUES (?, 'razorpay', ?, ?, ?, 'INR', 'refund_pending', ?)"
          ).run(order.id, parsed.data.razorpayOrderId, parsed.data.razorpayPaymentId, order.grandTotalPaise, now);
          db.exec("COMMIT");
          return NextResponse.json(
            {
              error: {
                code: "STOCK_EXHAUSTED_REFUND",
                message: "Payment arrived after the last piece was sold. Order flagged for automatic refund.",
              },
              order: getOrderById(order.id),
            },
            { status: 409 }
          );
        }

        // Re-commit stock directly if still available
        for (const it of order.items) {
          db.prepare("UPDATE inventory SET stock_qty = stock_qty - ?, updated_at = ? WHERE product_id = ?").run(
            it.qty,
            now,
            it.productId
          );
          db.prepare("UPDATE products SET sales_count = sales_count + ? WHERE id = ?").run(it.qty, it.productId);
        }
      } else {
        // Normal path: commit reservations & deduct real stock
        for (const r of activeRes) {
          db.prepare("UPDATE stock_reservations SET status = 'committed' WHERE id = ?").run(r.id);
          db.prepare(
            "UPDATE inventory SET stock_qty = MAX(0, stock_qty - ?), reserved_qty = MAX(0, reserved_qty - ?), updated_at = ? WHERE product_id = ?"
          ).run(r.qty, r.qty, now, r.product_id);
          db.prepare("UPDATE products SET sales_count = sales_count + ? WHERE id = ?").run(r.qty, r.product_id);
          db.prepare(
            "INSERT INTO stock_movements (product_id, delta_qty, reason, ref_order_id, actor, created_at) VALUES (?, ?, 'sale_committed', ?, 'payment_verify', ?)"
          ).run(r.product_id, -r.qty, order.id, now);
        }
      }

      db.prepare(
        "UPDATE orders SET status = 'paid', razorpay_payment_id = ?, updated_at = ? WHERE id = ?"
      ).run(parsed.data.razorpayPaymentId, now, order.id);

      db.prepare(
        "INSERT OR IGNORE INTO payments (order_id, provider, provider_order_id, provider_payment_id, amount_paise, currency, status, created_at) VALUES (?, 'razorpay', ?, ?, ?, 'INR', 'captured', ?)"
      ).run(order.id, parsed.data.razorpayOrderId, parsed.data.razorpayPaymentId, order.grandTotalPaise, now);

      // Clear shopper's bag after confirmed payment
      db.prepare("DELETE FROM cart_items WHERE cart_id = ?").run(cartId);

      db.prepare("INSERT INTO analytics_events (event_name, meta_json, created_at) VALUES (?, ?, ?)").run(
        "purchase",
        JSON.stringify({ orderNumber: order.orderNumber, totalPaise: order.grandTotalPaise }),
        now
      );

      db.exec("COMMIT");
    } catch (err) {
      db.exec("ROLLBACK");
      throw err;
    }

    logAudit(null, "razorpay", "payment_captured", "order", order.orderNumber, {
      paymentId: parsed.data.razorpayPaymentId,
      amountPaise: order.grandTotalPaise,
    });

    return NextResponse.json({ ok: true, order: getOrderById(order.id) });
  } catch (err) {
    return NextResponse.json(
      { error: { code: "VERIFY_ERROR", message: "Could not verify payment." }, detail: String(err) },
      { status: 500 }
    );
  }
}
