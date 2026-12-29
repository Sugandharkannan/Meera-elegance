import { NextResponse } from "next/server";
import { getDb } from "@/lib/db";
import { notifySchema } from "@/lib/validation";

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const parsed = notifySchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: { code: "INVALID_INPUT", message: parsed.error.issues[0]?.message || "Invalid contact" } },
        { status: 400 }
      );
    }
    const db = getDb();
    db.prepare(
      "INSERT INTO notify_requests (product_id, contact, created_at) VALUES (?, ?, ?)"
    ).run(parsed.data.productId, parsed.data.contact, new Date().toISOString());
    return NextResponse.json({
      ok: true,
      message: "We will notify you if a similar weave or restock becomes available.",
    });
  } catch {
    return NextResponse.json(
      { error: { code: "BAD_REQUEST", message: "Could not save notification request." } },
      { status: 400 }
    );
  }
}
