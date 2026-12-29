import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import {
  CART_COOKIE,
  SESSION_COOKIE,
  checkRateLimit,
  createSessionToken,
  hashOtp,
  setCookieOptions,
} from "@/lib/auth";
import { getDb, logAudit } from "@/lib/db";
import { otpVerifySchema } from "@/lib/validation";
import type { Role, UserSession } from "@/lib/types";

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const parsed = otpVerifySchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: { code: "INVALID_INPUT", message: parsed.error.issues[0]?.message || "Invalid input" } },
        { status: 400 }
      );
    }

    const identifier = parsed.data.identifier.toLowerCase();
    if (!checkRateLimit(`otp_verify:${identifier}`, 10, 10 * 60 * 1000)) {
      return NextResponse.json(
        { error: { code: "RATE_LIMITED", message: "Too many attempts. Please request a new OTP." } },
        { status: 429 }
      );
    }

    const db = getDb();
    const latest = db
      .prepare(
        "SELECT id, code_hash, expires_at, attempts, used FROM otp_codes WHERE identifier = ? AND used = 0 ORDER BY id DESC LIMIT 1"
      )
      .get(identifier) as
      | { id: number; code_hash: string; expires_at: string; attempts: number; used: number }
      | undefined;

    if (!latest || latest.used || new Date(latest.expires_at).getTime() < Date.now() || latest.attempts >= 5) {
      return NextResponse.json(
        { error: { code: "OTP_EXPIRED", message: "OTP expired or unavailable. Please request a new code." } },
        { status: 401 }
      );
    }

    const expectedHash = hashOtp(parsed.data.code);
    if (latest.code_hash !== expectedHash) {
      db.prepare("UPDATE otp_codes SET attempts = attempts + 1 WHERE id = ?").run(latest.id);
      return NextResponse.json(
        { error: { code: "OTP_INVALID", message: "Incorrect verification code." } },
        { status: 401 }
      );
    }

    db.prepare("UPDATE otp_codes SET used = 1 WHERE id = ?").run(latest.id);

    const isEmail = identifier.includes("@");
    let userRow = db
      .prepare(
        isEmail
          ? "SELECT id, name, phone, email, role, two_factor_enabled FROM users WHERE LOWER(email) = ?"
          : "SELECT id, name, phone, email, role, two_factor_enabled FROM users WHERE phone = ?"
      )
      .get(identifier) as Record<string, unknown> | undefined;

    if (!userRow) {
      const now = new Date().toISOString();
      const displayName = parsed.data.name || (isEmail ? identifier.split("@")[0] : "Valued Patron");
      const res = db
        .prepare(
          "INSERT INTO users (name, phone, email, role, two_factor_enabled, consent_marketing, created_at) VALUES (?, ?, ?, 'customer', 0, 0, ?)"
        )
        .run(displayName, isEmail ? null : identifier, isEmail ? identifier : null, now);
      userRow = db
        .prepare("SELECT id, name, phone, email, role, two_factor_enabled FROM users WHERE id = ?")
        .get(Number(res.lastInsertRowid)) as Record<string, unknown>;
    }

    const user: UserSession = {
      id: Number(userRow.id),
      name: String(userRow.name),
      phone: userRow.phone ? String(userRow.phone) : null,
      email: userRow.email ? String(userRow.email) : null,
      role: String(userRow.role) as Role,
      twoFactorEnabled: Boolean(userRow.two_factor_enabled),
    };

    // Associate guest cart with logged-in user (seamless cart preservation)
    const jar = await cookies();
    const cartId = jar.get(CART_COOKIE)?.value;
    if (cartId) {
      db.prepare("UPDATE carts SET user_id = ?, updated_at = ? WHERE id = ?").run(
        user.id,
        new Date().toISOString(),
        cartId
      );
    }

    logAudit(user.id, user.email || user.phone || user.name, "otp_login", "user", user.id, { role: user.role });

    const token = createSessionToken(user);
    const response = NextResponse.json({ ok: true, user });
    response.cookies.set(SESSION_COOKIE, token, setCookieOptions(7 * 24 * 60 * 60));
    return response;
  } catch {
    return NextResponse.json(
      { error: { code: "BAD_REQUEST", message: "Could not verify OTP." } },
      { status: 400 }
    );
  }
}
