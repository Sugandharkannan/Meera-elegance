import { NextResponse } from "next/server";
import { getProductBySlug, getProductReviews, listProducts } from "@/lib/db";

export async function GET(
  _req: Request,
  { params }: { params: Promise<{ slug: string }> }
) {
  const { slug } = await params;
  const product = getProductBySlug(slug);
  if (!product || !product.published) {
    return NextResponse.json(
      { error: { code: "NOT_FOUND", message: "Saree not found." } },
      { status: 404 }
    );
  }
  const reviews = getProductReviews(product.id);
  const related = listProducts({ fabric: product.fabric, limit: 5 }).items.filter(
    (p) => p.id !== product.id
  );
  const more =
    related.length < 4
      ? listProducts({ limit: 8 }).items.filter(
          (p) => p.id !== product.id && !related.some((r) => r.id === p.id)
        )
      : [];

  return NextResponse.json({
    product,
    reviews,
    related: [...related, ...more].slice(0, 4),
  });
}
