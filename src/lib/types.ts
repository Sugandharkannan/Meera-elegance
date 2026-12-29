export type Role = "customer" | "owner" | "manager" | "catalog_editor" | "order_packer" | "support";

export type OrderStatus =
  | "pending_payment"
  | "paid"
  | "processing"
  | "finishing"
  | "packed"
  | "shipped"
  | "delivered"
  | "cancelled"
  | "return_requested"
  | "refunded"
  | "stock_conflict_refund";

export interface StoreSettings {
  brandName: string;
  tagline: string;
  domain: string;
  cityAndAddress: string;
  supportPhone: string;
  supportEmail: string;
  gstin: string;
  returnWindow: string;
  announcementText: string;
  whatsappNumber: string;
  entrance: {
    enabled: boolean;
    scene1Heading: string;
    scene1Welcome: string;
    scene1Image: string;
    scene2Text: string;
    scene2Video: string;
    scene2Poster: string;
    scene3Text: string;
    scene3Video: string;
    scene3Poster: string;
    scene3ButtonLabel: string;
    scene4Heading: string;
    sceneOrder: string[];
  };
  offers: {
    tier1MinQty: number;
    tier1Percent: number;
    tier2MinQty: number;
    tier2Percent: number;
    tier3MinQty: number;
    tier3Percent: number;
    couponsStackWithOffers: boolean;
  };
  shipping: {
    indiaFreeShipping: boolean;
    indiaFlatPaise: number;
    internationalBasePaise: number;
    internationalPerKgPaise: number;
    dispatchDays: string;
    dyeingExtraDays: string;
    indiaDeliveryDays: string;
    intlDeliveryDays: string;
  };
  gstRatePercent: number;
}

export interface ProductImage {
  id: number;
  url: string;
  alt: string;
  sortOrder: number;
}

export interface Product {
  id: number;
  slug: string;
  sku: string;
  name: string;
  subtitle: string;
  description: string;
  fabric: string;
  weave: string;
  workType: string;
  colour: string;
  colourHex: string;
  occasion: string;
  pricePaise: number;
  salePricePaise: number | null;
  hsnCode: string;
  taxRatePercent: number;
  sareeLength: string;
  blouseDetails: string;
  weightGrams: number;
  washCare: string;
  origin: string;
  dispatchEstimate: string;
  madeToOrder: boolean;
  isFeatured: boolean;
  isNewArrival: boolean;
  isEntranceShowcase: boolean;
  badge: string | null;
  videoUrl: string | null;
  published: boolean;
  salesCount: number;
  stockQty: number;
  reservedQty: number;
  availableQty: number;
  images: ProductImage[];
  collections: string[];
  createdAt: string;
}

export interface AddonSelection {
  fallAndPico?: boolean;
  blouseStitching?: boolean;
  blouseMeasurements?: string;
  dyeing?: boolean;
  dyeingColour?: string;
}

export interface CartItemView {
  id: number;
  productId: number;
  slug: string;
  sku: string;
  name: string;
  fabric: string;
  colour: string;
  imageUrl: string;
  unitPricePaise: number;
  qty: number;
  availableQty: number;
  addons: AddonSelection;
  addonsPaise: number;
  lineTotalPaise: number;
  madeToOrder: boolean;
  dispatchEstimate: string;
}

export interface QuoteBreakdown {
  items: CartItemView[];
  totalSareeQty: number;
  subtotalPaise: number;
  addonsTotalPaise: number;
  tierOfferPercent: number;
  tierOfferLabel: string | null;
  tierDiscountPaise: number;
  couponCode: string | null;
  couponDiscountPaise: number;
  discountMessage: string;
  offerProgressMessage: string;
  shippingPaise: number;
  shippingLabel: string;
  taxableValuePaise: number;
  gstRatePercent: number;
  cgstPaise: number;
  sgstPaise: number;
  igstPaise: number;
  totalTaxPaise: number;
  grandTotalPaise: number;
  weightGrams: number;
  hasStockIssue: boolean;
  stockIssues: string[];
}

export interface OrderRecord {
  id: number;
  orderNumber: string;
  idempotencyKey: string;
  userId: number | null;
  guestEmail: string | null;
  guestPhone: string | null;
  customerName: string;
  status: OrderStatus;
  country: string;
  state: string;
  city: string;
  pincode: string;
  addressLine1: string;
  addressLine2: string;
  subtotalPaise: number;
  addonsTotalPaise: number;
  discountPaise: number;
  couponCode: string | null;
  shippingPaise: number;
  taxPaise: number;
  grandTotalPaise: number;
  currency: string;
  razorpayOrderId: string | null;
  razorpayPaymentId: string | null;
  reservationExpiresAt: string | null;
  trackingNumber: string | null;
  courierName: string | null;
  notes: string | null;
  createdAt: string;
  updatedAt: string;
  items: Array<{
    id: number;
    productId: number;
    sku: string;
    nameSnapshot: string;
    unitPricePaise: number;
    qty: number;
    addonsJson: string;
    addonsPaise: number;
    taxRatePercent: number;
    hsnCode: string;
    imageUrl: string;
    lineTotalPaise: number;
  }>;
}

export interface ReviewRecord {
  id: number;
  productId: number;
  userName: string;
  rating: number;
  comment: string;
  verifiedPurchase: boolean;
  createdAt: string;
}

export interface UserSession {
  id: number;
  name: string;
  phone: string | null;
  email: string | null;
  role: Role;
  twoFactorEnabled: boolean;
}
