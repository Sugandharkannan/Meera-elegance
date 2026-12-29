import { NextResponse } from "next/server";
import { requireStaff } from "@/lib/auth";
import { getDb, getOrderById } from "@/lib/db";

export async function GET() {
  const staff = await requireStaff();
  if (!staff) {
    return NextResponse.json({ error: { code: "UNAUTHORIZED", message: "Staff sign-in required." } }, { status: 401 });
  }
  const db = getDb();
  const rows = db.prepare("SELECT id FROM orders ORDER BY id DESC LIMIT 100").all() as Array<{ id: number }>;
  const orders = rows.map((r) => getOrderById(r.id)).filter(Boolean);
  return NextResponse.json({ orders });
}
