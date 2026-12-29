import { NextResponse } from "next/server";
import { getDb, listProducts } from "@/lib/db";

export async function GET(
  req: Request,
  { params }: { params: Promise<{ slug: string }> }
) {
  const { slug } = await params;
  const url = new URL(req.url);
  const db = getDb();
  const col = db
    .prepare("SELECT slug, name, description, hero_image FROM collections WHERE slug = ?")
    .get(slug) as { slug: string; name: string; description: string; hero_image: string } | undefined;

  if (!col) {
    return NextResponse.json(
      { error: { code: "NOT_FOUND", message: "Collection not found." } },
      { status: 404 }
    );
  }

  const page = Math.max(1, Number(url.searchParams.get("page") || 1));
  const limit = Math.min(48, Math.max(1, Number(url.searchParams.get("limit") || 16)));
  const result = listProducts({
    collection: slug,
    fabric: url.searchParams.get("fabric") || undefined,
    colour: url.searchParams.get("colour") || undefined,
    occasion: url.searchParams.get("occasion") || undefined,
    workType: url.searchParams.get("workType") || undefined,
    inStockOnly: url.searchParams.get("inStock") === "true",
    maxPricePaise: url.searchParams.get("maxPrice") ? Number(url.searchParams.get("maxPrice")) * 100 : undefined,
    sort: url.searchParams.get("sort") || undefined,
    limit,
    offset: (page - 1) * limit,
  });

  return NextResponse.json({
    collection: {
      slug: col.slug,
      name: col.name,
      description: col.description,
      heroImage: col.hero_image,
    },
    items: result.items,
    total: result.total,
    page,
    limit,
    totalPages: Math.max(1, Math.ceil(result.total / limit)),
  });
}
