import { NextResponse } from "next/server";
import { requireStaff } from "@/lib/auth";
import { getDb, logAudit } from "@/lib/db";

export async function GET() {
  const staff = await requireStaff();
  if (!staff) {
    return NextResponse.json({ error: { code: "UNAUTHORIZED", message: "Staff sign-in required." } }, { status: 401 });
  }
  const db = getDb();
  const coupons = (
    db.prepare("SELECT * FROM coupons ORDER BY created_at DESC").all() as Array<Record<string, unknown>>
  ).map((r) => ({ ...r }));
  return NextResponse.json({ coupons });
}

export async function POST(req: Request) {
  const staff = await requireStaff(["owner", "manager"]);
  if (!staff) {
    return NextResponse.json({ error: { code: "FORBIDDEN", message: "Owner or manager role required." } }, { status: 403 });
  }
  const body = (await req.json()) as {
    code: string;
    description: string;
    discountType: "percent" | "flat_paise";
    value: number;
    minOrderRupees?: number;
    active?: boolean;
  };
  const code = (body.code || "").trim().toUpperCase();
  if (!code || code.length < 3) {
    return NextResponse.json({ error: { code: "INVALID_CODE", message: "Coupon code too short." } }, { status: 400 });
  }
  const db = getDb();
  db.prepare(
    `INSERT INTO coupons (code, description, discount_type, value, min_order_paise, active, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?)
     ON CONFLICT(code) DO UPDATE SET description = excluded.description, discount_type = excluded.discount_type,
     value = excluded.value, min_order_paise = excluded.min_order_paise, active = excluded.active`
  ).run(
    code,
    body.description || "Custom offer",
    body.discountType === "flat_paise" ? "flat_paise" : "percent",
    Number(body.value || 10),
    Math.round((body.minOrderRupees || 0) * 100),
    body.active === false ? 0 : 1,
    new Date().toISOString()
  );
  logAudit(staff.id, staff.email || staff.name, "upsert_coupon", "coupon", code, body as Record<string, unknown>);
  return NextResponse.json({ ok: true });
}
