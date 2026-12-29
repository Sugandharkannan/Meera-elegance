import { NextResponse } from "next/server";
import { verifyWebhookSignature } from "@/lib/auth";
import { getDb, logAudit } from "@/lib/db";

/**
 * Idempotent Razorpay Webhook endpoint (Section 10 steps 3-4):
 * - Verifies HMAC signature against RAW body.
 * - Inserts event_id into unique webhook_events table so duplicate webhooks are processed once only.
 */
export async function POST(req: Request) {
  const rawBody = await req.text();
  const signature = req.headers.get("x-razorpay-signature") || "";
  const eventId = req.headers.get("x-razorpay-event-id") || `evt_${signature.slice(0, 24)}`;

  if (!verifyWebhookSignature(rawBody, signature)) {
    return NextResponse.json({ error: "Invalid webhook signature" }, { status: 400 });
  }

  let payload: Record<string, unknown>;
  try {
    payload = JSON.parse(rawBody) as Record<string, unknown>;
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const db = getDb();
  const now = new Date().toISOString();
  const eventType = String(payload.event || "unknown");

  // Single-processing guarantee
  const exists = db
    .prepare("SELECT event_id FROM webhook_events WHERE event_id = ?")
    .get(eventId);
  if (exists) {
    return NextResponse.json({ ok: true, duplicate: true });
  }

  db.prepare(
    "INSERT INTO webhook_events (event_id, event_type, payload_json, processed_at) VALUES (?, ?, ?, ?)"
  ).run(eventId, eventType, rawBody, now);

  logAudit(null, "webhook:razorpay", eventType, "webhook", eventId, { status: "recorded" });
  return NextResponse.json({ ok: true, duplicate: false });
}
