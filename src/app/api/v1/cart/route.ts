import { NextResponse } from "next/server";
import { CART_COOKIE, getOrCreateCartId, setCookieOptions } from "@/lib/auth";
import { buildServerQuote, getCartItemsForCartId } from "@/lib/pricing";

export async function GET(req: Request) {
  const url = new URL(req.url);
  const couponCode = url.searchParams.get("coupon");
  const country = url.searchParams.get("country") || "India";
  const state = url.searchParams.get("state") || "Tamil Nadu";

  const cartId = await getOrCreateCartId();
  const items = getCartItemsForCartId(cartId);
  const quote = buildServerQuote(items, { couponCode, country, state });

  const res = NextResponse.json({ cartId, quote });
  res.cookies.set(CART_COOKIE, cartId, setCookieOptions(30 * 24 * 60 * 60));
  return res;
}
