import { NextResponse } from "next/server";
import { getOrCreateCartId } from "@/lib/auth";
import { getDb, getProductById } from "@/lib/db";
import { buildServerQuote, getCartItemsForCartId } from "@/lib/pricing";
import { updateCartItemSchema } from "@/lib/validation";

export async function PATCH(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const itemId = Number(id);
    const body = await req.json();
    const parsed = updateCartItemSchema.safeParse(body);
    if (!parsed.success || !Number.isInteger(itemId)) {
      return NextResponse.json(
        { error: { code: "INVALID_INPUT", message: "Invalid cart update." } },
        { status: 400 }
      );
    }

    const cartId = await getOrCreateCartId();
    const db = getDb();
    const row = db
      .prepare("SELECT id, product_id, addons_json FROM cart_items WHERE id = ? AND cart_id = ?")
      .get(itemId, cartId) as { id: number; product_id: number; addons_json: string } | undefined;

    if (!row) {
      return NextResponse.json(
        { error: { code: "NOT_FOUND", message: "Bag item not found." } },
        { status: 404 }
      );
    }

    if (parsed.data.qty === 0) {
      db.prepare("DELETE FROM cart_items WHERE id = ? AND cart_id = ?").run(itemId, cartId);
    } else {
      const product = getProductById(row.product_id);
      if (!product || product.availableQty < parsed.data.qty) {
        return NextResponse.json(
          {
            error: {
              code: "OUT_OF_STOCK",
              message: `Only ${product?.availableQty ?? 0} piece(s) available.`,
            },
          },
          { status: 409 }
        );
      }
      const nextAddons = parsed.data.addons ? JSON.stringify(parsed.data.addons) : row.addons_json;
      db.prepare("UPDATE cart_items SET qty = ?, addons_json = ? WHERE id = ? AND cart_id = ?").run(
        parsed.data.qty,
        nextAddons,
        itemId,
        cartId
      );
    }

    const quote = buildServerQuote(getCartItemsForCartId(cartId));
    return NextResponse.json({ ok: true, quote });
  } catch {
    return NextResponse.json(
      { error: { code: "BAD_REQUEST", message: "Could not update bag item." } },
      { status: 400 }
    );
  }
}

export async function DELETE(
  _req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const itemId = Number(id);
  const cartId = await getOrCreateCartId();
  const db = getDb();
  db.prepare("DELETE FROM cart_items WHERE id = ? AND cart_id = ?").run(itemId, cartId);
  const quote = buildServerQuote(getCartItemsForCartId(cartId));
  return NextResponse.json({ ok: true, quote });
}
