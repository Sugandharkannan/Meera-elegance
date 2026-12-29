import { NextResponse } from "next/server";
import { getStoreSettings } from "@/lib/db";

export async function GET() {
  return NextResponse.json({ settings: getStoreSettings() });
}
