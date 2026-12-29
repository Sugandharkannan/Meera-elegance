import { NextResponse } from "next/server";
import { requireStaff } from "@/lib/auth";
import { getStoreSettings, saveStoreSettings } from "@/lib/db";
import type { StoreSettings } from "@/lib/types";

export async function GET() {
  const staff = await requireStaff();
  if (!staff) {
    return NextResponse.json({ error: { code: "UNAUTHORIZED", message: "Staff sign-in required." } }, { status: 401 });
  }
  return NextResponse.json({ settings: getStoreSettings() });
}

export async function PUT(req: Request) {
  const staff = await requireStaff(["owner", "manager"]);
  if (!staff) {
    return NextResponse.json({ error: { code: "FORBIDDEN", message: "Owner or manager role required." } }, { status: 403 });
  }
  const current = getStoreSettings();
  const patch = (await req.json()) as Partial<StoreSettings>;
  const merged: StoreSettings = {
    ...current,
    ...patch,
    entrance: { ...current.entrance, ...(patch.entrance || {}) },
    offers: { ...current.offers, ...(patch.offers || {}) },
    shipping: { ...current.shipping, ...(patch.shipping || {}) },
  };
  const saved = saveStoreSettings(merged, staff.email || staff.name);
  return NextResponse.json({ ok: true, settings: saved });
}
