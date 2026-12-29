import { z } from "zod";

export const addonSelectionSchema = z
  .object({
    fallAndPico: z.boolean().optional(),
    blouseStitching: z.boolean().optional(),
    blouseMeasurements: z.string().max(400).optional(),
    dyeing: z.boolean().optional(),
    dyeingColour: z.string().max(80).optional(),
  })
  .optional();

export const addCartItemSchema = z.object({
  productId: z.number().int().positive(),
  qty: z.number().int().min(1).max(20).default(1),
  addons: addonSelectionSchema,
});

export const updateCartItemSchema = z.object({
  qty: z.number().int().min(0).max(20),
  addons: addonSelectionSchema,
});

export const otpRequestSchema = z.object({
  identifier: z.string().trim().min(5).max(120),
  channel: z.enum(["phone", "email"]).optional(),
});

export const otpVerifySchema = z.object({
  identifier: z.string().trim().min(5).max(120),
  code: z.string().trim().regex(/^\d{6}$/, "Enter the 6-digit OTP"),
  name: z.string().trim().min(1).max(100).optional(),
});

export const checkoutQuoteSchema = z.object({
  couponCode: z.string().trim().max(40).optional().nullable(),
  country: z.string().trim().min(2).max(60).default("India"),
  state: z.string().trim().max(80).default("Tamil Nadu"),
});

export const checkoutReserveSchema = z.object({
  idempotencyKey: z.string().trim().min(8).max(120),
  customerName: z.string().trim().min(2).max(120),
  email: z.string().trim().email().max(120),
  phone: z.string().trim().min(8).max(20),
  country: z.string().trim().min(2).max(60).default("India"),
  state: z.string().trim().min(2).max(80),
  city: z.string().trim().min(2).max(80),
  pincode: z.string().trim().min(4).max(12),
  addressLine1: z.string().trim().min(4).max(200),
  addressLine2: z.string().trim().max(200).optional().default(""),
  couponCode: z.string().trim().max(40).optional().nullable(),
  notes: z.string().trim().max(400).optional().default(""),
});

export const paymentVerifySchema = z.object({
  orderId: z.number().int().positive(),
  razorpayOrderId: z.string().trim().min(4).max(120),
  razorpayPaymentId: z.string().trim().min(4).max(120),
  razorpaySignature: z.string().trim().min(16).max(256),
  simulateFailure: z.boolean().optional(),
});

export const returnRequestSchema = z.object({
  reason: z.enum(["damaged", "defective", "wrong_item"]),
  description: z.string().trim().min(10).max(1000),
  evidenceUrls: z.array(z.string().max(400)).max(5).optional().default([]),
});

export const adminProductSchema = z.object({
  name: z.string().trim().min(3).max(140),
  slug: z.string().trim().min(3).max(160).optional(),
  sku: z.string().trim().min(2).max(60),
  subtitle: z.string().trim().max(200).optional().default(""),
  description: z.string().trim().min(5).max(3000),
  fabric: z.string().trim().min(2).max(60),
  weave: z.string().trim().max(80).optional().default("Handloom"),
  workType: z.string().trim().max(80).optional().default("Zari"),
  colour: z.string().trim().min(2).max(50),
  colourHex: z.string().trim().regex(/^#[0-9A-Fa-f]{6}$/).optional().default("#6E1423"),
  occasion: z.string().trim().max(60).optional().default("Festive & Bridal"),
  priceRupees: z.number().positive().max(1000000),
  salePriceRupees: z.number().positive().max(1000000).nullable().optional(),
  stockQty: z.number().int().min(0).max(10000),
  weightGrams: z.number().int().min(100).max(5000).optional().default(650),
  sareeLength: z.string().trim().max(120).optional().default("5.5 metres"),
  blouseDetails: z.string().trim().max(200).optional().default("0.8 metre unstitched matching blouse piece"),
  washCare: z.string().trim().max(200).optional().default("Dry clean only. Store in muslin."),
  origin: z.string().trim().max(80).optional().default("India"),
  hsnCode: z.string().trim().max(20).optional().default("5007"),
  taxRatePercent: z.number().min(0).max(28).optional().default(5),
  dispatchEstimate: z.string().trim().max(120).optional().default("3–4 working days"),
  madeToOrder: z.boolean().optional().default(false),
  published: z.boolean().optional().default(true),
  isFeatured: z.boolean().optional().default(false),
  isNewArrival: z.boolean().optional().default(true),
  badge: z.string().trim().max(40).nullable().optional(),
  imageUrl: z.string().trim().min(1).max(400),
  secondaryImageUrl: z.string().trim().max(400).optional(),
  collections: z.array(z.string()).optional().default(["new-arrivals"]),
});

export const newsletterSchema = z.object({
  email: z.string().trim().email().max(120),
  consent: z.boolean().refine((v) => v === true, "Consent is required"),
});

export const notifySchema = z.object({
  productId: z.number().int().positive(),
  contact: z.string().trim().min(5).max(120),
});
