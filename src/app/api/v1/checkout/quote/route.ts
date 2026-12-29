import { NextResponse } from "next/server";
import { getOrCreateCartId } from "@/lib/auth";
import { buildServerQuote, getCartItemsForCartId } from "@/lib/pricing";
import { checkoutQuoteSchema } from "@/lib/validation";

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const parsed = checkoutQuoteSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: { code: "INVALID_INPUT", message: parsed.error.issues[0]?.message || "Invalid quote request" } },
        { status: 400 }
      );
    }

    const cartId = await getOrCreateCartId();
    const items = getCartItemsForCartId(cartId);
    const quote = buildServerQuote(items, {
      couponCode: parsed.data.couponCode,
      country: parsed.data.country,
      state: parsed.data.state,
    });

    return NextResponse.json({ quote });
  } catch {
    return NextResponse.json(
      { error: { code: "BAD_REQUEST", message: "Could not calculate quote." } },
      { status: 400 }
    );
  }
}
