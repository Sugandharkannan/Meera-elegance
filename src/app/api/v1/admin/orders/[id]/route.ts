import { NextResponse } from "next/server";
import { requireStaff } from "@/lib/auth";
import { getDb, getOrderById, logAudit } from "@/lib/db";

const VALID_STATUSES = [
  "pending_payment",
  "paid",
  "processing",
  "finishing",
  "packed",
  "shipped",
  "delivered",
  "cancelled",
  "return_requested",
  "refunded",
  "stock_conflict_refund",
];

export async function PATCH(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const staff = await requireStaff(["owner", "manager", "order_packer", "support"]);
  if (!staff) {
    return NextResponse.json({ error: { code: "FORBIDDEN", message: "Order staff role required." } }, { status: 403 });
  }

  const { id } = await params;
  const order = getOrderById(id);
  if (!order) {
    return NextResponse.json({ error: { code: "NOT_FOUND", message: "Order not found." } }, { status: 404 });
  }

  const body = (await req.json()) as {
    status?: string;
    trackingNumber?: string;
    courierName?: string;
    notes?: string;
  };
  const db = getDb();
  const now = new Date().toISOString();

  if (body.status && VALID_STATUSES.includes(body.status)) {
    db.prepare("UPDATE orders SET status = ?, updated_at = ? WHERE id = ?").run(body.status, now, order.id);
  }
  if (body.trackingNumber !== undefined) {
    db.prepare("UPDATE orders SET tracking_number = ?, courier_name = ?, updated_at = ? WHERE id = ?").run(
      body.trackingNumber,
      body.courierName || order.courierName || "Shiprocket Express",
      now,
      order.id
    );
  }
  if (body.notes !== undefined) {
    db.prepare("UPDATE orders SET notes = ?, updated_at = ? WHERE id = ?").run(body.notes, now, order.id);
  }

  logAudit(staff.id, staff.email || staff.name, "update_order", "order", order.orderNumber, body as Record<string, unknown>);
  return NextResponse.json({ ok: true, order: getOrderById(order.id) });
}
