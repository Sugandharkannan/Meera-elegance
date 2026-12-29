import { NextResponse } from "next/server";
import { requireStaff } from "@/lib/auth";
import { getDb, getProductById, listProducts, logAudit } from "@/lib/db";
import { adminProductSchema } from "@/lib/validation";

function slugify(input: string): string {
  return input
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 120);
}

export async function GET() {
  const staff = await requireStaff();
  if (!staff) {
    return NextResponse.json({ error: { code: "UNAUTHORIZED", message: "Staff sign-in required." } }, { status: 401 });
  }
  const result = listProducts({ includeUnpublished: true, limit: 100 });
  return NextResponse.json({ items: result.items, total: result.total });
}

export async function POST(req: Request) {
  const staff = await requireStaff(["owner", "manager", "catalog_editor"]);
  if (!staff) {
    return NextResponse.json({ error: { code: "FORBIDDEN", message: "Catalog editor permission required." } }, { status: 403 });
  }

  try {
    const body = await req.json();
    const parsed = adminProductSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: { code: "INVALID_INPUT", message: parsed.error.issues[0]?.message || "Invalid saree details." } },
        { status: 400 }
      );
    }

    const d = parsed.data;
    const db = getDb();
    const now = new Date().toISOString();
    const slug = `${slugify(d.slug || d.name)}-${Date.now().toString(36).slice(-4)}`;
    const pricePaise = Math.round(d.priceRupees * 100);
    const salePricePaise = d.salePriceRupees ? Math.round(d.salePriceRupees * 100) : null;

    const res = db
      .prepare(
        `INSERT INTO products (
          slug, sku, name, subtitle, description, fabric, weave, work_type, colour, colour_hex,
          occasion, price_paise, sale_price_paise, hsn_code, tax_rate_percent, saree_length,
          blouse_details, weight_grams, wash_care, origin, dispatch_estimate, made_to_order,
          is_featured, is_new_arrival, is_entrance_showcase, badge, published, sales_count,
          created_at, updated_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 0, ?, ?, 0, ?, ?)`
      )
      .run(
        slug,
        d.sku,
        d.name,
        d.subtitle,
        d.description,
        d.fabric,
        d.weave,
        d.workType,
        d.colour,
        d.colourHex,
        d.occasion,
        pricePaise,
        salePricePaise,
        d.hsnCode,
        d.taxRatePercent,
        d.sareeLength,
        d.blouseDetails,
        d.weightGrams,
        d.washCare,
        d.origin,
        d.dispatchEstimate,
        d.madeToOrder ? 1 : 0,
        d.isFeatured ? 1 : 0,
        d.isNewArrival ? 1 : 0,
        d.badge || null,
        d.published ? 1 : 0,
        now,
        now
      );

    const productId = Number(res.lastInsertRowid);
    db.prepare("INSERT INTO product_images (product_id, url, alt, sort_order) VALUES (?, ?, ?, 0)").run(
      productId,
      d.imageUrl,
      d.name
    );
    if (d.secondaryImageUrl) {
      db.prepare("INSERT INTO product_images (product_id, url, alt, sort_order) VALUES (?, ?, ?, 1)").run(
        productId,
        d.secondaryImageUrl,
        `${d.name} alternate view`
      );
    }

    db.prepare("INSERT INTO inventory (product_id, stock_qty, reserved_qty, updated_at) VALUES (?, ?, 0, ?)").run(
      productId,
      d.stockQty,
      now
    );

    const findCol = db.prepare("SELECT id FROM collections WHERE slug = ?");
    const linkCol = db.prepare(
      "INSERT OR IGNORE INTO collection_products (collection_id, product_id) VALUES (?, ?)"
    );
    const colSlugs = Array.from(new Set(["all", ...d.collections, d.fabric.toLowerCase().replace(/\s+/g, "-")]));
    for (const s of colSlugs) {
      const col = findCol.get(s) as { id: number } | undefined;
      if (col) linkCol.run(col.id, productId);
    }

    logAudit(staff.id, staff.email || staff.name, "create_product", "product", productId, {
      sku: d.sku,
      name: d.name,
      stockQty: d.stockQty,
    });

    return NextResponse.json({ ok: true, product: getProductById(productId) }, { status: 201 });
  } catch (err) {
    return NextResponse.json(
      { error: { code: "CREATE_FAILED", message: "Could not create saree (check duplicate SKU)." }, detail: String(err) },
      { status: 400 }
    );
  }
}
