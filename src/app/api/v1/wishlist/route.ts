import { NextResponse } from "next/server";
import { CART_COOKIE, getCurrentUser, getOrCreateCartId, setCookieOptions } from "@/lib/auth";
import { getDb, getProductById } from "@/lib/db";

export async function GET() {
  const user = await getCurrentUser();
  const cartId = await getOrCreateCartId();
  const ownerKey = user ? `user:${user.id}` : `cart:${cartId}`;
  const db = getDb();
  const rows = db
    .prepare("SELECT product_id FROM wishlists WHERE owner_key = ? ORDER BY created_at DESC")
    .all(ownerKey) as Array<{ product_id: number }>;

  const products = rows
    .map((r) => getProductById(Number(r.product_id)))
    .filter((p): p is NonNullable<typeof p> => Boolean(p && p.published));

  const res = NextResponse.json({
    productIds: products.map((p) => p.id),
    items: products,
  });
  res.cookies.set(CART_COOKIE, cartId, setCookieOptions(30 * 24 * 60 * 60));
  return res;
}

export async function POST(req: Request) {
  try {
    const body = (await req.json()) as { productId?: number };
    const productId = Number(body.productId);
    if (!Number.isInteger(productId) || productId <= 0) {
      return NextResponse.json({ error: { code: "INVALID_INPUT", message: "Invalid productId" } }, { status: 400 });
    }
    const user = await getCurrentUser();
    const cartId = await getOrCreateCartId();
    const ownerKey = user ? `user:${user.id}` : `cart:${cartId}`;
    const db = getDb();

    const exists = db
      .prepare("SELECT id FROM wishlists WHERE owner_key = ? AND product_id = ?")
      .get(ownerKey, productId) as { id: number } | undefined;

    let saved = false;
    if (exists) {
      db.prepare("DELETE FROM wishlists WHERE id = ?").run(exists.id);
      saved = false;
    } else {
      db.prepare("INSERT INTO wishlists (owner_key, product_id, created_at) VALUES (?, ?, ?)").run(
        ownerKey,
        productId,
        new Date().toISOString()
      );
      saved = true;
    }

    const rows = db
      .prepare("SELECT product_id FROM wishlists WHERE owner_key = ?")
      .all(ownerKey) as Array<{ product_id: number }>;

    const res = NextResponse.json({
      ok: true,
      saved,
      productIds: rows.map((r) => Number(r.product_id)),
    });
    res.cookies.set(CART_COOKIE, cartId, setCookieOptions(30 * 24 * 60 * 60));
    return res;
  } catch {
    return NextResponse.json({ error: { code: "BAD_REQUEST", message: "Could not update wishlist" } }, { status: 400 });
  }
}
