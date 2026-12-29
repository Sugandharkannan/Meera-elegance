import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { getDb, getOrderById } from "@/lib/db";

export async function GET(req: Request) {
  const url = new URL(req.url);
  const orderNumber = url.searchParams.get("orderNumber");
  const contact = url.searchParams.get("contact")?.toLowerCase().trim();

  // Guest order tracking lookup requires matching email or phone
  if (orderNumber) {
    const order = getOrderById(orderNumber);
    if (!order) {
      return NextResponse.json(
        { error: { code: "NOT_FOUND", message: "No order found with that reference." } },
        { status: 404 }
      );
    }
    const user = await getCurrentUser();
    const matchesOwner = user && (user.id === order.userId || ["owner", "manager", "support"].includes(user.role));
    const matchesContact =
      contact &&
      ((order.guestEmail && order.guestEmail.toLowerCase() === contact) ||
        (order.guestPhone && order.guestPhone.replace(/\D/g, "").endsWith(contact.replace(/\D/g, ""))));
    if (!matchesOwner && !matchesContact) {
      return NextResponse.json(
        { error: { code: "FORBIDDEN", message: "Please provide the email or phone used for this order." } },
        { status: 403 }
      );
    }
    return NextResponse.json({ order });
  }

  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ orders: [] });
  }

  const db = getDb();
  const rows = db
    .prepare("SELECT id FROM orders WHERE user_id = ? OR LOWER(guest_email) = LOWER(?) ORDER BY created_at DESC LIMIT 50")
    .all(user.id, user.email || "") as Array<{ id: number }>;

  const orders = rows.map((r) => getOrderById(r.id)).filter(Boolean);
  return NextResponse.json({ orders });
}
