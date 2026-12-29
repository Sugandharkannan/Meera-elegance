import type { StoreSettings } from "./types";

export const ADDON_PRICES_PAISE = {
  fallAndPico: 45000, // ₹450
  blouseStitching: 185000, // ₹1,850
  dyeing: 120000, // ₹1,200
} as const;

export const DEFAULT_STORE_SETTINGS: StoreSettings = {
  brandName: process.env.BRAND_NAME || "MEERA",
  tagline: "Heirloom sarees woven with temple grace",
  domain: process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000",
  cityAndAddress:
    process.env.CITY_AND_ADDRESS || "14 Temple Street, Mylapore, Chennai, Tamil Nadu 600004",
  supportPhone: process.env.SUPPORT_PHONE || "+91 98400 00000",
  supportEmail: process.env.SUPPORT_EMAIL || "care@meeralooms.example",
  gstin: process.env.GSTIN || "33XXXXX0000X1Z5",
  returnWindow: process.env.RETURN_WINDOW || "7 days from delivery",
  announcementText:
    "Festive Loom Offer: 10% off 1–2 sarees · 12% off 3–4 · 15% off 5+ | Free shipping across India",
  whatsappNumber: (process.env.SUPPORT_PHONE || "919840000000").replace(/\D/g, ""),
  entrance: {
    enabled: true,
    scene1Heading: "MEERA",
    scene1Welcome: "Where temple heritage meets living handloom silk.",
    scene1Image: "/media/lord_perumal.jpg",
    scene2Text: "Every drape opens like a sanctum door — luminous, quiet, timeless.",
    scene2Video: "/media/sample_1.mp4",
    scene2Poster: "/media/saree-crimson.jpg",
    scene3Text: "Zari, satin, katan and brocade crafted for generations to keep.",
    scene3Video: "/media/sample_2.mp4",
    scene3Poster: "/media/saree-navy.jpg",
    scene3ButtonLabel: "Shop the collection",
    scene4Heading: "Signature Sample Edit",
    sceneOrder: ["darshan", "scene2", "scene3", "showcase"],
  },
  offers: {
    tier1MinQty: 1,
    tier1Percent: 10,
    tier2MinQty: 3,
    tier2Percent: 12,
    tier3MinQty: 5,
    tier3Percent: 15,
    couponsStackWithOffers: false,
  },
  shipping: {
    indiaFreeShipping: true,
    indiaFlatPaise: 0,
    internationalBasePaise: 220000, // ₹2,200 base
    internationalPerKgPaise: 95000, // ₹950 per additional kg
    dispatchDays: "3–4 working days",
    dyeingExtraDays: "3–5 extra working days",
    indiaDeliveryDays: "5–7 business days after dispatch",
    intlDeliveryDays: "8–15 business days after dispatch",
  },
  gstRatePercent: 5,
};

export const MENU_STRUCTURE = [
  { label: "New Arrivals", href: "/collections/new-arrivals" },
  {
    label: "Premium",
    href: "/collections/premium",
    children: [
      { label: "Paper Silk", href: "/collections/paper-silk" },
      { label: "Organza", href: "/collections/organza" },
      { label: "Tissue", href: "/collections/tissue" },
      { label: "Kora", href: "/collections/kora" },
    ],
  },
  {
    label: "Satin",
    href: "/collections/satin",
    children: [
      { label: "Satin Silk", href: "/collections/satin-silk" },
      { label: "Satin Katan", href: "/collections/satin-katan" },
    ],
  },
  {
    label: "Mashru",
    href: "/collections/mashru",
    children: [
      { label: "Mashru Crepe", href: "/collections/mashru-crepe" },
      { label: "Mashru Katan", href: "/collections/mashru-katan" },
    ],
  },
  { label: "Bridal", href: "/collections/bridal" },
  { label: "Crepe Silk", href: "/collections/crepe-silk" },
  { label: "Dupion", href: "/collections/dupion" },
  { label: "Gota Patti", href: "/collections/gota-patti" },
  {
    label: "Shop by Price",
    href: "/collections/all",
    children: [
      { label: "Under ₹5,000", href: "/collections/under-5000" },
      { label: "Under ₹7,000", href: "/collections/under-7000" },
      { label: "Under ₹10,000", href: "/collections/under-10000" },
      { label: "Under ₹15,000", href: "/collections/under-15000" },
    ],
  },
  { label: "Offers", href: "/collections/offers" },
] as const;

export const RESERVATION_TTL_MINUTES = 15;
export const DEMO_ADMIN_EMAIL = "owner@meeralooms.example";
export const DEMO_ADMIN_PHONE = "9840000000";
