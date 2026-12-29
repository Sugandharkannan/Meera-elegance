import { NextResponse } from "next/server";
import { listProducts } from "@/lib/db";

export async function GET(req: Request) {
  const url = new URL(req.url);
  const q = (url.searchParams.get("q") || "").trim();
  const limit = Math.min(40, Math.max(1, Number(url.searchParams.get("limit") || 16)));
  const result = listProducts({
    search: q,
    sort: url.searchParams.get("sort") || undefined,
    limit,
  });
  return NextResponse.json({ query: q, items: result.items, total: result.total });
}
