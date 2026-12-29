import { NextResponse } from "next/server";
import { requireStaff } from "@/lib/auth";
import { listProducts } from "@/lib/db";

export async function GET() {
  const staff = await requireStaff();
  if (!staff) {
    return NextResponse.json({ error: { code: "UNAUTHORIZED", message: "Staff sign-in required." } }, { status: 401 });
  }
  const items = listProducts({ includeUnpublished: true, limit: 100 }).items;
  const header = "sku,name,fabric,colour,price_inr,sale_price_inr,stock_qty,available_qty,published";
  const rows = items.map((p) =>
    [
      p.sku,
      `"${p.name.replace(/"/g, '""')}"`,
      p.fabric,
      p.colour,
      Math.round(p.pricePaise / 100),
      p.salePricePaise ? Math.round(p.salePricePaise / 100) : "",
      p.stockQty,
      p.availableQty,
      p.published ? "yes" : "no",
    ].join(",")
  );

  return new NextResponse([header, ...rows].join("\n"), {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": 'attachment; filename="meera-catalogue.csv"',
    },
  });
}
