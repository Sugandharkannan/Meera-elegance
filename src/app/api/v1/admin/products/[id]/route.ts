import { NextResponse } from "next/server";
import { requireStaff } from "@/lib/auth";
import { getDb, getProductById, logAudit } from "@/lib/db";

export async function PATCH(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const staff = await requireStaff(["owner", "manager", "catalog_editor"]);
  if (!staff) {
    return NextResponse.json({ error: { code: "FORBIDDEN", message: "Catalog permission required." } }, { status: 403 });
  }
  const { id } = await params;
  const productId = Number(id);
  const existing = getProductById(productId);
  if (!existing) {
    return NextResponse.json({ error: { code: "NOT_FOUND", message: "Product not found." } }, { status: 404 });
  }

  const body = (await req.json()) as {
    published?: boolean;
    stockQty?: number;
    priceRupees?: number;
    salePriceRupees?: number | null;
    isEntranceShowcase?: boolean;
  };
  const db = getDb();
  const now = new Date().toISOString();

  if (typeof body.published === "boolean") {
    db.prepare("UPDATE products SET published = ?, updated_at = ? WHERE id = ?").run(
      body.published ? 1 : 0,
      now,
      productId
    );
  }
  if (typeof body.isEntranceShowcase === "boolean") {
    db.prepare("UPDATE products SET is_entrance_showcase = ?, updated_at = ? WHERE id = ?").run(
      body.isEntranceShowcase ? 1 : 0,
      now,
      productId
    );
  }
  if (typeof body.priceRupees === "number" && body.priceRupees > 0) {
    db.prepare("UPDATE products SET price_paise = ?, updated_at = ? WHERE id = ?").run(
      Math.round(body.priceRupees * 100),
      now,
      productId
    );
  }
  if (body.salePriceRupees !== undefined) {
    db.prepare("UPDATE products SET sale_price_paise = ?, updated_at = ? WHERE id = ?").run(
      body.salePriceRupees ? Math.round(body.salePriceRupees * 100) : null,
      now,
      productId
    );
  }
  if (typeof body.stockQty === "number" && body.stockQty >= 0) {
    db.prepare("UPDATE inventory SET stock_qty = ?, updated_at = ? WHERE product_id = ?").run(
      Math.floor(body.stockQty),
      now,
      productId
    );
    db.prepare(
      "INSERT INTO stock_movements (product_id, delta_qty, reason, actor, created_at) VALUES (?, ?, 'admin_adjust', ?, ?)"
    ).run(productId, Math.floor(body.stockQty) - existing.stockQty, staff.email || staff.name, now);
  }

  logAudit(staff.id, staff.email || staff.name, "update_product", "product", productId, body as Record<string, unknown>);
  return NextResponse.json({ ok: true, product: getProductById(productId) });
}

export async function DELETE(
  _req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const staff = await requireStaff(["owner", "manager"]);
  if (!staff) {
    return NextResponse.json({ error: { code: "FORBIDDEN", message: "Owner or manager role required." } }, { status: 403 });
  }
  const { id } = await params;
  const productId = Number(id);
  const db = getDb();
  db.prepare("UPDATE products SET published = 0, updated_at = ? WHERE id = ?").run(
    new Date().toISOString(),
    productId
  );
  logAudit(staff.id, staff.email || staff.name, "archive_product", "product", productId);
  return NextResponse.json({ ok: true });
}
