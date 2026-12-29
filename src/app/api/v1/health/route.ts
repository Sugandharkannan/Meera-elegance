import { NextResponse } from "next/server";
import { getDb, releaseExpiredReservations } from "@/lib/db";

export async function GET() {
  try {
    const db = getDb();
    db.prepare("SELECT 1").get();
    const released = releaseExpiredReservations();
    return NextResponse.json({ status: "ok", releasedExpiredReservations: released });
  } catch (err) {
    return NextResponse.json({ status: "error", message: String(err) }, { status: 500 });
  }
}
