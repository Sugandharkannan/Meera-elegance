import { NextResponse } from "next/server";
import { getDb } from "@/lib/db";
import { newsletterSchema } from "@/lib/validation";

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const parsed = newsletterSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: { code: "INVALID_INPUT", message: parsed.error.issues[0]?.message || "Invalid email" } },
        { status: 400 }
      );
    }
    const db = getDb();
    db.prepare(
      "INSERT OR IGNORE INTO newsletter_subscribers (email, consent, created_at) VALUES (?, 1, ?)"
    ).run(parsed.data.email.toLowerCase(), new Date().toISOString());
    return NextResponse.json({ ok: true, message: "Thank you — you are on our loom dispatch list." });
  } catch {
    return NextResponse.json(
      { error: { code: "BAD_REQUEST", message: "Could not subscribe." } },
      { status: 400 }
    );
  }
}
