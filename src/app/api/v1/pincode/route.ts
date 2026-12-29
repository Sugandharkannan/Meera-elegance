import { NextResponse } from "next/server";

const PREFIX_MAP: Record<string, { city: string; state: string; eta: string }> = {
  "11": { city: "New Delhi", state: "Delhi", eta: "6–7 business days" },
  "40": { city: "Mumbai", state: "Maharashtra", eta: "5–7 business days" },
  "50": { city: "Hyderabad", state: "Telangana", eta: "5–6 business days" },
  "56": { city: "Bengaluru", state: "Karnataka", eta: "4–6 business days" },
  "60": { city: "Chennai", state: "Tamil Nadu", eta: "3–5 business days" },
  "64": { city: "Coimbatore", state: "Tamil Nadu", eta: "4–5 business days" },
  "68": { city: "Kochi", state: "Kerala", eta: "5–6 business days" },
  "70": { city: "Kolkata", state: "West Bengal", eta: "6–7 business days" },
  "30": { city: "Jaipur", state: "Rajasthan", eta: "6–7 business days" },
  "38": { city: "Ahmedabad", state: "Gujarat", eta: "5–7 business days" },
  "41": { city: "Pune", state: "Maharashtra", eta: "5–7 business days" },
  "53": { city: "Visakhapatnam", state: "Andhra Pradesh", eta: "5–6 business days" },
};

export async function GET(req: Request) {
  const url = new URL(req.url);
  const code = (url.searchParams.get("code") || "").replace(/\D/g, "");
  if (code.length !== 6) {
    return NextResponse.json(
      { serviceable: false, message: "Enter a valid 6-digit Indian pincode." },
      { status: 400 }
    );
  }
  const hit = PREFIX_MAP[code.slice(0, 2)];
  return NextResponse.json({
    serviceable: true,
    pincode: code,
    city: hit?.city || "",
    state: hit?.state || "India",
    eta: hit?.eta || "5–7 business days after dispatch",
    freeShipping: true,
  });
}
