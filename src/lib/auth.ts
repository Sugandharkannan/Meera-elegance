import crypto from "node:crypto";
import { cookies } from "next/headers";
import { getDb } from "./db";
import type { Role, UserSession } from "./types";

export const SESSION_COOKIE = "meera_session";
export const CART_COOKIE = "meera_cart";

function getSessionSecret(): string {
  const configuredSecret = process.env.SESSION_SECRET;
  if (
    process.env.NODE_ENV === "production" &&
    (!configuredSecret || configuredSecret.length < 32)
  ) {
    throw new Error("SESSION_SECRET must be set to at least 32 characters in production.");
  }
  return configuredSecret || "dev-local-session-secret-change-me-in-production-32bytes";
}

// Simple in-memory rate limiter for local single-node dev (Redis in prod)
const rateBuckets = new Map<string, { count: number; resetAt: number }>();

export function checkRateLimit(key: string, maxRequests: number, windowMs: number): boolean {
  const now = Date.now();
  const bucket = rateBuckets.get(key);
  if (!bucket || bucket.resetAt <= now) {
    rateBuckets.set(key, { count: 1, resetAt: now + windowMs });
    return true;
  }
  if (bucket.count >= maxRequests) return false;
  bucket.count += 1;
  return true;
}

function sign(payload: string): string {
  return crypto.createHmac("sha256", getSessionSecret()).update(payload).digest("base64url");
}

export function createSessionToken(user: UserSession): string {
  const exp = Date.now() + 7 * 24 * 60 * 60 * 1000;
  const data = Buffer.from(JSON.stringify({ uid: user.id, role: user.role, exp })).toString("base64url");
  return `${data}.${sign(data)}`;
}

export function verifySessionToken(token: string | undefined): { uid: number; role: Role } | null {
  if (!token) return null;
  const parts = token.split(".");
  if (parts.length !== 2) return null;
  const [data, sig] = parts;
  const expected = sign(data);
  if (sig.length !== expected.length) return null;
  if (!crypto.timingSafeEqual(Buffer.from(sig), Buffer.from(expected))) return null;
  try {
    const parsed = JSON.parse(Buffer.from(data, "base64url").toString("utf8")) as {
      uid: number;
      role: Role;
      exp: number;
    };
    if (Date.now() > parsed.exp) return null;
    return { uid: parsed.uid, role: parsed.role };
  } catch {
    return null;
  }
}

export async function getCurrentUser(): Promise<UserSession | null> {
  const jar = await cookies();
  const token = jar.get(SESSION_COOKIE)?.value;
  const verified = verifySessionToken(token);
  if (!verified) return null;
  const db = getDb();
  const row = db
    .prepare("SELECT id, name, phone, email, role, two_factor_enabled FROM users WHERE id = ?")
    .get(verified.uid) as Record<string, unknown> | undefined;
  if (!row) return null;
  return {
    id: Number(row.id),
    name: String(row.name),
    phone: row.phone ? String(row.phone) : null,
    email: row.email ? String(row.email) : null,
    role: String(row.role) as Role,
    twoFactorEnabled: Boolean(row.two_factor_enabled),
  };
}

export const STAFF_ROLES: Role[] = ["owner", "manager", "catalog_editor", "order_packer", "support"];

export function isStaffRole(role: Role): boolean {
  return STAFF_ROLES.includes(role);
}

export async function requireStaff(allowed?: Role[]): Promise<UserSession | null> {
  const user = await getCurrentUser();
  if (!user) return null;
  if (!isStaffRole(user.role)) return null;
  if (allowed && !allowed.includes(user.role)) return null;
  return user;
}

export async function getOrCreateCartId(): Promise<string> {
  const jar = await cookies();
  const existing = jar.get(CART_COOKIE)?.value;
  const db = getDb();
  const now = new Date().toISOString();
  if (existing && /^[a-zA-Z0-9_-]{12,64}$/.test(existing)) {
    db.prepare("INSERT OR IGNORE INTO carts (id, updated_at) VALUES (?, ?)").run(existing, now);
    return existing;
  }
  const cartId = crypto.randomBytes(18).toString("base64url");
  db.prepare("INSERT INTO carts (id, updated_at) VALUES (?, ?)").run(cartId, now);
  return cartId;
}

export function hashOtp(code: string): string {
  return crypto.createHmac("sha256", getSessionSecret()).update(`otp:${code}`).digest("hex");
}

export function createRazorpayOrderSignature(orderId: string, paymentId: string): string {
  const secret = process.env.RAZORPAY_KEY_SECRET || "dev-razorpay-secret-change-me";
  return crypto.createHmac("sha256", secret).update(`${orderId}|${paymentId}`).digest("hex");
}

export function verifyRazorpaySignature(
  orderId: string,
  paymentId: string,
  signature: string
): boolean {
  const expected = createRazorpayOrderSignature(orderId, paymentId);
  if (signature.length !== expected.length) return false;
  return crypto.timingSafeEqual(Buffer.from(signature), Buffer.from(expected));
}

export function verifyWebhookSignature(rawBody: string, signature: string): boolean {
  const secret = process.env.RAZORPAY_WEBHOOK_SECRET || "dev-razorpay-webhook-secret-change-me";
  const expected = crypto.createHmac("sha256", secret).update(rawBody).digest("hex");
  if (signature.length !== expected.length) return false;
  return crypto.timingSafeEqual(Buffer.from(signature), Buffer.from(expected));
}

export function setCookieOptions(maxAgeSeconds: number) {
  return {
    httpOnly: true,
    sameSite: "lax" as const,
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: maxAgeSeconds,
  };
}
