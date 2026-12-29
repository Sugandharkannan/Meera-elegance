import { NextResponse } from "next/server";
import { checkRateLimit, hashOtp } from "@/lib/auth";
import { getDb } from "@/lib/db";
import { otpRequestSchema } from "@/lib/validation";

export async function POST(req: Request) {
  if (process.env.NEXT_PUBLIC_PREVIEW_MODE === "true") {
    return NextResponse.json(
      { error: { code: "PREVIEW_MODE", message: "Sign-in is disabled in this public preview." } },
      { status: 503 }
    );
  }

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

    if (process.env.NODE_ENV === "production") {
      return NextResponse.json(
        { error: { code: "OTP_UNAVAILABLE", message: "Sign-in is not configured yet." } },
        { status: 503 }
      );
    }

    const code = "123456";
    const expiresAt = new Date(Date.now() + 10 * 60 * 1000).toISOString();

    const db = getDb();
    db.prepare(
      "INSERT INTO otp_codes (identifier, code_hash, expires_at, attempts, used, created_at) VALUES (?, ?, ?, 0, 0, ?)"
    ).run(identifier, hashOtp(code), expiresAt, new Date().toISOString());

    return NextResponse.json({
      ok: true,
      message: "Demo mode: use OTP 123456 to sign in.",
      demoOtp: "123456",
      expiresAt,
    });
  } catch {
    return NextResponse.json(
      { error: { code: "BAD_REQUEST", message: "Could not process OTP request." } },
      { status: 400 }
    );
  }
}
