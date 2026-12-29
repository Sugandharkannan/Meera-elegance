import { NextResponse } from "next/server";
import { CART_COOKIE, getOrCreateCartId, setCookieOptions } from "@/lib/auth";
import { getDb, getProductById } from "@/lib/db";
import { buildServerQuote, getCartItemsForCartId } from "@/lib/pricing";
import { addCartItemSchema } from "@/lib/validation";

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const parsed = addCartItemSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: { code: "INVALID_INPUT", message: parsed.error.issues[0]?.message || "Invalid item" } },
        { status: 400 }
      );
    }

    const product = getProductById(parsed.data.productId);
    if (!product || !product.published) {
      return NextResponse.json(
        { error: { code: "NOT_FOUND", message: "Saree not found." } },
        { status: 404 }
      );
    }

    const cartId = await getOrCreateCartId();
    const db = getDb();
    const addonsJson = JSON.stringify(parsed.data.addons || {});

    const existing = db
      .prepare(
        "SELECT id, qty FROM cart_items WHERE cart_id = ? AND product_id = ? AND addons_json = ?"
      )
      .get(cartId, product.id, addonsJson) as { id: number; qty: number } | undefined;

    const targetQty = (existing?.qty || 0) + parsed.data.qty;
    if (product.availableQty < targetQty) {
      return NextResponse.json(
        {
          error: {
            code: "OUT_OF_STOCK",
            message:
              product.availableQty === 0
                ? "This saree is currently sold out."
                : `Only ${product.availableQty} piece(s) currently available.`,
          },
        },
        { status: 409 }
      );
    }

    const now = new Date().toISOString();
    if (existing) {
      db.prepare("UPDATE cart_items SET qty = ? WHERE id = ?").run(targetQty, existing.id);
    } else {
      db.prepare(
        "INSERT INTO cart_items (cart_id, product_id, qty, addons_json, created_at) VALUES (?, ?, ?, ?, ?)"
      ).run(cartId, product.id, parsed.data.qty, addonsJson, now);
    }
    db.prepare("UPDATE carts SET updated_at = ? WHERE id = ?").run(now, cartId);

    const items = getCartItemsForCartId(cartId);
    const quote = buildServerQuote(items);
    const res = NextResponse.json({ ok: true, quote });
    res.cookies.set(CART_COOKIE, cartId, setCookieOptions(30 * 24 * 60 * 60));
    return res;
  } catch {
    return NextResponse.json(
      { error: { code: "BAD_REQUEST", message: "Could not add item to bag." } },
      { status: 400 }
    );
  }
}
