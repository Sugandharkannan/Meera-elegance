import { NextResponse } from "next/server";
import { listProducts } from "@/lib/db";

export async function GET(req: Request) {
  const url = new URL(req.url);
  const collection = url.searchParams.get("collection") || undefined;
  const fabric = url.searchParams.get("fabric") || undefined;
  const colour = url.searchParams.get("colour") || undefined;
  const occasion = url.searchParams.get("occasion") || undefined;
  const workType = url.searchParams.get("workType") || undefined;
  const inStockOnly = url.searchParams.get("inStock") === "true";
  const maxPrice = url.searchParams.get("maxPrice");
  const minPrice = url.searchParams.get("minPrice");
  const search = url.searchParams.get("q") || undefined;
  const sort = url.searchParams.get("sort") || undefined;
  const page = Math.max(1, Number(url.searchParams.get("page") || 1));
  const limit = Math.min(48, Math.max(1, Number(url.searchParams.get("limit") || 16)));
  const offset = (page - 1) * limit;

  const result = listProducts({
    collection,
    fabric,
    colour,
    occasion,
    workType,
    inStockOnly,
    maxPricePaise: maxPrice ? Number(maxPrice) * 100 : undefined,
    minPricePaise: minPrice ? Number(minPrice) * 100 : undefined,
    search,
    sort,
    limit,
    offset,
  });

  return NextResponse.json({
    items: result.items,
    total: result.total,
    page,
    limit,
    totalPages: Math.max(1, Math.ceil(result.total / limit)),
  });
}
