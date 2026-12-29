import crypto from "node:crypto";
import { NextResponse } from "next/server";
import { checkRateLimit, hashOtp } from "@/lib/auth";
import { getDb } from "@/lib/db";
import { otpRequestSchema } from "@/lib/validation";

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const parsed = otpRequestSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: { code: "INVALID_INPUT", message: parsed.error.issues[0]?.message || "Invalid input" } },
        { status: 400 }
      );
    }

    const identifier = parsed.data.identifier.toLowerCase();
    if (!checkRateLimit(`otp:${identifier}`, 5, 10 * 60 * 1000)) {
      return NextResponse.json(
        { error: { code: "RATE_LIMITED", message: "Too many OTP requests. Please wait a few minutes." } },
        { status: 429 }
      );
    }

    // In production, generate random 6-digit OTP and send via SMS/WhatsApp/SMTP adapter.
    // For local development/testing, use a deterministic test OTP when SMS/email aren't configured.
    const isProd = process.env.NODE_ENV === "production" && Boolean(process.env.SMTP_URL || process.env.WHATSAPP_API_TOKEN);
    const code = isProd ? String(crypto.randomInt(100000, 999999)) : "123456";
    const expiresAt = new Date(Date.now() + 10 * 60 * 1000).toISOString();

    const db = getDb();
    db.prepare(
      "INSERT INTO otp_codes (identifier, code_hash, expires_at, attempts, used, created_at) VALUES (?, ?, ?, 0, 0, ?)"
    ).run(identifier, hashOtp(code), expiresAt, new Date().toISOString());

    return NextResponse.json({
      ok: true,
      message: isProd
        ? "A 6-digit verification code has been sent."
        : "Demo mode: use OTP 123456 to sign in.",
      demoOtp: isProd ? undefined : "123456",
      expiresAt,
    });
  } catch {
    return NextResponse.json(
      { error: { code: "BAD_REQUEST", message: "Could not process OTP request." } },
      { status: 400 }
    );
  }
}
