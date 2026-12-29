import { NextResponse } from "next/server";
import { getDb, getOrderById, logAudit } from "@/lib/db";
import { returnRequestSchema } from "@/lib/validation";

export async function POST(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const order = getOrderById(id);
    if (!order) {
      return NextResponse.json(
        { error: { code: "NOT_FOUND", message: "Order not found." } },
        { status: 404 }
      );
    }

    if (!["delivered", "shipped", "paid", "processing", "packed"].includes(order.status)) {
      return NextResponse.json(
        { error: { code: "INVALID_STATE", message: "Returns can only be requested for paid or delivered orders." } },
        { status: 400 }
      );
    }

    const body = await req.json();
    const parsed = returnRequestSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: { code: "INVALID_INPUT", message: parsed.error.issues[0]?.message || "Please describe the issue." } },
        { status: 400 }
      );
    }

    const db = getDb();
    const now = new Date().toISOString();
    db.prepare(
      "INSERT INTO returns (order_id, reason, description, evidence_json, status, created_at) VALUES (?, ?, ?, ?, 'requested', ?)"
    ).run(order.id, parsed.data.reason, parsed.data.description, JSON.stringify(parsed.data.evidenceUrls), now);

    db.prepare("UPDATE orders SET status = 'return_requested', updated_at = ? WHERE id = ?").run(now, order.id);
    logAudit(null, order.guestEmail || "customer", "return_requested", "order", order.orderNumber, {
      reason: parsed.data.reason,
    });

    return NextResponse.json({
      ok: true,
      message: "Your return/exchange request has been recorded. Our support team will respond within 1 working day.",
    });
  } catch {
    return NextResponse.json(
      { error: { code: "BAD_REQUEST", message: "Could not submit return request." } },
      { status: 400 }
    );
  }
}
