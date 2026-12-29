import { NextResponse } from "next/server";
import { getDb } from "@/lib/db";

const ALLOWED_EVENTS = new Set([
  "entrance_skipped",
  "entrance_completed",
  "view_item",
  "search",
  "add_to_cart",
  "begin_checkout",
  "payment_failed",
  "purchase",
]);

export async function POST(req: Request) {
  try {
    const body = (await req.json()) as { event?: string; meta?: Record<string, unknown> };
    if (!body?.event || !ALLOWED_EVENTS.has(body.event)) {
      return NextResponse.json({ ok: false }, { status: 400 });
    }
    const db = getDb();
    db.prepare("INSERT INTO analytics_events (event_name, meta_json, created_at) VALUES (?, ?, ?)").run(
      body.event,
      JSON.stringify(body.meta || {}),
      new Date().toISOString()
    );
    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ ok: false }, { status: 400 });
  }
}
