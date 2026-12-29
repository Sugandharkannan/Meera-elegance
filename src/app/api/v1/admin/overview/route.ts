import { NextResponse } from "next/server";
import { requireStaff } from "@/lib/auth";
import { getDb, listProducts } from "@/lib/db";

export async function GET() {
  const staff = await requireStaff();
  if (!staff) {
    return NextResponse.json({ error: { code: "UNAUTHORIZED", message: "Staff sign-in required." } }, { status: 401 });
  }

  const db = getDb();
  const revenueRow = db
    .prepare(
      "SELECT COUNT(*) as orders, COALESCE(SUM(grand_total_paise), 0) as revenue FROM orders WHERE status IN ('paid','processing','finishing','packed','shipped','delivered')"
    )
    .get() as { orders: number; revenue: number };

  const failedRow = db
    .prepare("SELECT COUNT(*) as c FROM analytics_events WHERE event_name = 'payment_failed'")
    .get() as { c: number };

  const pendingCarts = db
    .prepare("SELECT COUNT(DISTINCT cart_id) as c FROM cart_items")
    .get() as { c: number };

  const allProducts = listProducts({ includeUnpublished: true, limit: 100 }).items;
  const lowStock = allProducts.filter((p) => p.availableQty <= 2);
  const topProducts = [...allProducts].sort((a, b) => b.salesCount - a.salesCount).slice(0, 5);

  const recentAudit = (
    db
      .prepare("SELECT id, actor_label, action, entity_type, entity_id, details_json, created_at FROM audit_logs ORDER BY id DESC LIMIT 30")
      .all() as Array<Record<string, unknown>>
  ).map((r) => ({ ...r }));

  const orderCount = Number(revenueRow.orders || 0);
  const revenuePaise = Number(revenueRow.revenue || 0);

  return NextResponse.json({
    metrics: {
      totalSalesPaise: revenuePaise,
      paidOrdersCount: orderCount,
      averageOrderValuePaise: orderCount > 0 ? Math.round(revenuePaise / orderCount) : 0,
      lowStockCount: lowStock.length,
      activeCartsCount: Number(pendingCarts.c || 0),
      failedPaymentsCount: Number(failedRow.c || 0),
      totalProducts: allProducts.length,
    },
    lowStock: lowStock.map((p) => ({
      id: p.id,
      sku: p.sku,
      name: p.name,
      availableQty: p.availableQty,
      stockQty: p.stockQty,
      reservedQty: p.reservedQty,
    })),
    topProducts: topProducts.map((p) => ({
      id: p.id,
      sku: p.sku,
      name: p.name,
      salesCount: p.salesCount,
      availableQty: p.availableQty,
      pricePaise: p.salePricePaise ?? p.pricePaise,
    })),
    recentAudit,
  });
}
