import { DatabaseSync } from "node:sqlite";
import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import { DEFAULT_STORE_SETTINGS } from "./config";
import type {
  AddonSelection,
  OrderRecord,
  OrderStatus,
  Product,
  ReviewRecord,
  StoreSettings,
} from "./types";

const DB_PATH = process.env.SQLITE_DB_PATH
  ? path.resolve(process.cwd(), process.env.SQLITE_DB_PATH)
  : path.join(process.cwd(), "data", "meera.db");

declare global {
  // eslint-disable-next-line no-var
  var __meeraDb: DatabaseSync | undefined;
  // eslint-disable-next-line no-var
  var __meeraDbPath: string | undefined;
}

export function getDb(): DatabaseSync {
  if (global.__meeraDb && global.__meeraDbPath === DB_PATH) {
    return global.__meeraDb;
  }

  fs.mkdirSync(path.dirname(DB_PATH), { recursive: true });
  const db = new DatabaseSync(DB_PATH);
  db.exec("PRAGMA journal_mode = WAL;");
  db.exec("PRAGMA busy_timeout = 10000;");
  db.exec("PRAGMA foreign_keys = ON;");

  initSchema(db);
  seedIfEmpty(db);

  global.__meeraDb = db;
  global.__meeraDbPath = DB_PATH;
  return db;
}

function initSchema(db: DatabaseSync) {
  db.exec(`
    CREATE TABLE IF NOT EXISTS settings (
      key TEXT PRIMARY KEY,
      value_json TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      phone TEXT UNIQUE,
      email TEXT UNIQUE,
      role TEXT NOT NULL DEFAULT 'customer',
      two_factor_enabled INTEGER NOT NULL DEFAULT 0,
      consent_marketing INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS otp_codes (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      identifier TEXT NOT NULL,
      code_hash TEXT NOT NULL,
      expires_at TEXT NOT NULL,
      attempts INTEGER NOT NULL DEFAULT 0,
      used INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS addresses (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      label TEXT NOT NULL DEFAULT 'Home',
      recipient_name TEXT NOT NULL,
      phone TEXT NOT NULL,
      country TEXT NOT NULL DEFAULT 'India',
      state TEXT NOT NULL,
      city TEXT NOT NULL,
      pincode TEXT NOT NULL,
      address_line1 TEXT NOT NULL,
      address_line2 TEXT NOT NULL DEFAULT '',
      is_default INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS collections (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      slug TEXT UNIQUE NOT NULL,
      name TEXT NOT NULL,
      description TEXT NOT NULL DEFAULT '',
      hero_image TEXT NOT NULL DEFAULT '/media/saree-maroon.jpg',
      sort_order INTEGER NOT NULL DEFAULT 0
    );

    CREATE TABLE IF NOT EXISTS products (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      slug TEXT UNIQUE NOT NULL,
      sku TEXT UNIQUE NOT NULL,
      name TEXT NOT NULL,
      subtitle TEXT NOT NULL DEFAULT '',
      description TEXT NOT NULL,
      fabric TEXT NOT NULL,
      weave TEXT NOT NULL DEFAULT 'Handloom',
      work_type TEXT NOT NULL DEFAULT 'Zari',
      colour TEXT NOT NULL,
      colour_hex TEXT NOT NULL DEFAULT '#6E1423',
      occasion TEXT NOT NULL DEFAULT 'Festive & Bridal',
      price_paise INTEGER NOT NULL CHECK(price_paise >= 0),
      sale_price_paise INTEGER CHECK(sale_price_paise IS NULL OR sale_price_paise >= 0),
      hsn_code TEXT NOT NULL DEFAULT '5007',
      tax_rate_percent REAL NOT NULL DEFAULT 5,
      saree_length TEXT NOT NULL DEFAULT '5.5 metres',
      blouse_details TEXT NOT NULL DEFAULT '0.8 metre unstitched matching blouse piece',
      weight_grams INTEGER NOT NULL DEFAULT 650,
      wash_care TEXT NOT NULL DEFAULT 'Dry clean only. Store in muslin.',
      origin TEXT NOT NULL DEFAULT 'India',
      dispatch_estimate TEXT NOT NULL DEFAULT '3–4 working days',
      made_to_order INTEGER NOT NULL DEFAULT 0,
      is_featured INTEGER NOT NULL DEFAULT 0,
      is_new_arrival INTEGER NOT NULL DEFAULT 0,
      is_entrance_showcase INTEGER NOT NULL DEFAULT 0,
      badge TEXT,
      video_url TEXT,
      published INTEGER NOT NULL DEFAULT 1,
      sales_count INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS product_images (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      product_id INTEGER NOT NULL REFERENCES products(id) ON DELETE CASCADE,
      url TEXT NOT NULL,
      alt TEXT NOT NULL DEFAULT '',
      sort_order INTEGER NOT NULL DEFAULT 0
    );

    CREATE TABLE IF NOT EXISTS collection_products (
      collection_id INTEGER NOT NULL REFERENCES collections(id) ON DELETE CASCADE,
      product_id INTEGER NOT NULL REFERENCES products(id) ON DELETE CASCADE,
      PRIMARY KEY (collection_id, product_id)
    );

    CREATE TABLE IF NOT EXISTS inventory (
      product_id INTEGER PRIMARY KEY REFERENCES products(id) ON DELETE CASCADE,
      stock_qty INTEGER NOT NULL CHECK(stock_qty >= 0),
      reserved_qty INTEGER NOT NULL DEFAULT 0 CHECK(reserved_qty >= 0),
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS stock_reservations (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      order_id INTEGER NOT NULL,
      product_id INTEGER NOT NULL REFERENCES products(id) ON DELETE CASCADE,
      qty INTEGER NOT NULL CHECK(qty > 0),
      status TEXT NOT NULL DEFAULT 'active', -- active | committed | released | expired
      expires_at TEXT NOT NULL,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS stock_movements (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      product_id INTEGER NOT NULL REFERENCES products(id) ON DELETE CASCADE,
      delta_qty INTEGER NOT NULL,
      reason TEXT NOT NULL,
      ref_order_id INTEGER,
      actor TEXT NOT NULL DEFAULT 'system',
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS carts (
      id TEXT PRIMARY KEY,
      user_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS cart_items (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      cart_id TEXT NOT NULL REFERENCES carts(id) ON DELETE CASCADE,
      product_id INTEGER NOT NULL REFERENCES products(id) ON DELETE CASCADE,
      qty INTEGER NOT NULL CHECK(qty > 0),
      addons_json TEXT NOT NULL DEFAULT '{}',
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS wishlists (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      owner_key TEXT NOT NULL,
      product_id INTEGER NOT NULL REFERENCES products(id) ON DELETE CASCADE,
      created_at TEXT NOT NULL,
      UNIQUE(owner_key, product_id)
    );

    CREATE TABLE IF NOT EXISTS coupons (
      code TEXT PRIMARY KEY,
      description TEXT NOT NULL,
      discount_type TEXT NOT NULL, -- percent | flat_paise
      value INTEGER NOT NULL,
      min_order_paise INTEGER NOT NULL DEFAULT 0,
      active INTEGER NOT NULL DEFAULT 1,
      expires_at TEXT,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS orders (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      order_number TEXT UNIQUE NOT NULL,
      idempotency_key TEXT UNIQUE NOT NULL,
      user_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
      guest_email TEXT,
      guest_phone TEXT,
      customer_name TEXT NOT NULL,
      status TEXT NOT NULL,
      country TEXT NOT NULL DEFAULT 'India',
      state TEXT NOT NULL,
      city TEXT NOT NULL,
      pincode TEXT NOT NULL,
      address_line1 TEXT NOT NULL,
      address_line2 TEXT NOT NULL DEFAULT '',
      subtotal_paise INTEGER NOT NULL,
      addons_total_paise INTEGER NOT NULL DEFAULT 0,
      discount_paise INTEGER NOT NULL DEFAULT 0,
      coupon_code TEXT,
      shipping_paise INTEGER NOT NULL DEFAULT 0,
      tax_paise INTEGER NOT NULL DEFAULT 0,
      grand_total_paise INTEGER NOT NULL,
      currency TEXT NOT NULL DEFAULT 'INR',
      razorpay_order_id TEXT UNIQUE,
      razorpay_payment_id TEXT UNIQUE,
      reservation_expires_at TEXT,
      tracking_number TEXT,
      courier_name TEXT,
      notes TEXT,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS order_items (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      order_id INTEGER NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
      product_id INTEGER NOT NULL REFERENCES products(id),
      sku TEXT NOT NULL,
      name_snapshot TEXT NOT NULL,
      unit_price_paise INTEGER NOT NULL,
      qty INTEGER NOT NULL,
      addons_json TEXT NOT NULL DEFAULT '{}',
      addons_paise INTEGER NOT NULL DEFAULT 0,
      tax_rate_percent REAL NOT NULL DEFAULT 5,
      hsn_code TEXT NOT NULL DEFAULT '5007',
      image_url TEXT NOT NULL,
      line_total_paise INTEGER NOT NULL
    );

    CREATE TABLE IF NOT EXISTS payments (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      order_id INTEGER NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
      provider TEXT NOT NULL DEFAULT 'razorpay',
      provider_order_id TEXT NOT NULL,
      provider_payment_id TEXT UNIQUE NOT NULL,
      amount_paise INTEGER NOT NULL,
      currency TEXT NOT NULL DEFAULT 'INR',
      status TEXT NOT NULL,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS webhook_events (
      event_id TEXT PRIMARY KEY,
      event_type TEXT NOT NULL,
      payload_json TEXT NOT NULL,
      processed_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS returns (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      order_id INTEGER NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
      reason TEXT NOT NULL,
      description TEXT NOT NULL,
      evidence_json TEXT NOT NULL DEFAULT '[]',
      status TEXT NOT NULL DEFAULT 'requested',
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS reviews (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      product_id INTEGER NOT NULL REFERENCES products(id) ON DELETE CASCADE,
      user_name TEXT NOT NULL,
      rating INTEGER NOT NULL CHECK(rating BETWEEN 1 AND 5),
      comment TEXT NOT NULL,
      verified_purchase INTEGER NOT NULL DEFAULT 1,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS newsletter_subscribers (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      email TEXT UNIQUE NOT NULL,
      consent INTEGER NOT NULL DEFAULT 1,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS notify_requests (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      product_id INTEGER NOT NULL REFERENCES products(id) ON DELETE CASCADE,
      contact TEXT NOT NULL,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS analytics_events (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      event_name TEXT NOT NULL,
      meta_json TEXT NOT NULL DEFAULT '{}',
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS audit_logs (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      actor_id INTEGER,
      actor_label TEXT NOT NULL,
      action TEXT NOT NULL,
      entity_type TEXT NOT NULL,
      entity_id TEXT NOT NULL,
      details_json TEXT NOT NULL DEFAULT '{}',
      created_at TEXT NOT NULL
    );

    CREATE INDEX IF NOT EXISTS idx_products_fabric ON products(fabric);
    CREATE INDEX IF NOT EXISTS idx_products_colour ON products(colour);
    CREATE INDEX IF NOT EXISTS idx_products_published ON products(published);
    CREATE INDEX IF NOT EXISTS idx_reservations_expires ON stock_reservations(status, expires_at);
    CREATE INDEX IF NOT EXISTS idx_orders_status ON orders(status);
    CREATE INDEX IF NOT EXISTS idx_orders_user ON orders(user_id);
  `);
}

function seedIfEmpty(db: DatabaseSync) {
  const existing = db.prepare("SELECT value_json FROM settings WHERE key = 'store'").get() as
    | { value_json: string }
    | undefined;
  const now = new Date().toISOString();

  if (!existing) {
    db.prepare("INSERT INTO settings (key, value_json, updated_at) VALUES (?, ?, ?)").run(
      "store",
      JSON.stringify(DEFAULT_STORE_SETTINGS),
      now
    );
  }

  // Seed default owner & staff accounts (for demo local OTP login)
  const ownerExists = db
    .prepare("SELECT id FROM users WHERE email = ?")
    .get("owner@meeralooms.example");
  if (!ownerExists) {
    db.prepare(
      "INSERT INTO users (name, phone, email, role, two_factor_enabled, consent_marketing, created_at) VALUES (?, ?, ?, ?, 1, 1, ?)"
    ).run("Meera Store Owner", "9840000000", "owner@meeralooms.example", "owner", now);
    db.prepare(
      "INSERT INTO users (name, phone, email, role, two_factor_enabled, consent_marketing, created_at) VALUES (?, ?, ?, ?, 0, 1, ?)"
    ).run("Ananya Patron", "9840011111", "patron@example.com", "customer", now);
  }

  // Seed collections
  const colCount = db.prepare("SELECT COUNT(*) as c FROM collections").get() as { c: number };
  if (colCount.c === 0) {
    const collections = [
      ["all", "All Sarees", "Every handpicked weave from our flagship house.", "/media/saree-maroon.jpg", 1],
      ["new-arrivals", "New Arrivals", "Freshly unfolded looms and single-piece releases.", "/media/saree-crimson.jpg", 2],
      ["premium", "Premium Edit", "Paper silk, organza, tissue and kora weaves.", "/media/saree-maroon.jpg", 3],
      ["paper-silk", "Paper Silk", "Featherlight crisp sheen with quiet zari borders.", "/media/saree-maroon.jpg", 4],
      ["organza", "Organza", "Airy translucent weaves suited for sunlit ceremonies.", "/media/saree-navy.jpg", 5],
      ["tissue", "Tissue", "Luminous metallic zari interwoven with fine silk.", "/media/saree-maroon.jpg", 6],
      ["kora", "Kora", "Structured silk-cotton heritage drapes.", "/media/saree-crimson.jpg", 7],
      ["satin", "Satin Edit", "Liquid drape satin silk and satin katan.", "/media/saree-crimson.jpg", 8],
      ["satin-silk", "Satin Silk", "Soft mirror-gloss silk for evening receptions.", "/media/saree-navy.jpg", 9],
      ["satin-katan", "Satin Katan", "Classic katan body woven with a supple satin lustre.", "/media/saree-crimson.jpg", 10],
      ["mashru", "Mashru", "Rich silk exterior with breathable comfort underneath.", "/media/saree-maroon.jpg", 11],
      ["mashru-crepe", "Mashru Crepe", "Fluid crepe fall married to traditional sheen.", "/media/saree-crimson.jpg", 12],
      ["mashru-katan", "Mashru Katan", "Ceremonial mashru katan weaves in jewel tones.", "/media/saree-navy.jpg", 13],
      ["bridal", "Bridal Edit", "Heirloom vermilion, maroon and gold-bordered trousseaus.", "/media/saree-crimson.jpg", 14],
      ["crepe-silk", "Crepe Silk", "Supple, travel-friendly drapes with timeless zari.", "/media/saree-navy.jpg", 15],
      ["dupion", "Dupion", "Textured crisp silk with festive luminosity.", "/media/saree-maroon.jpg", 16],
      ["gota-patti", "Gota Patti", "Hand-finished gota and sequin temple borders.", "/media/saree-maroon.jpg", 17],
      ["under-5000", "Under ₹5,000", "Graceful everyday and gifting sarees under ₹5,000.", "/media/saree-navy.jpg", 18],
      ["under-7000", "Under ₹7,000", "Festive staples curated under ₹7,000.", "/media/saree-maroon.jpg", 19],
      ["under-10000", "Under ₹10,000", "Refined celebratory weaves under ₹10,000.", "/media/saree-crimson.jpg", 20],
      ["under-15000", "Under ₹15,000", "Statement heirloom sarees under ₹15,000.", "/media/saree-navy.jpg", 21],
      ["offers", "Festive Offers", "Eligible for tiered 10% / 12% / 15% savings.", "/media/saree-crimson.jpg", 22],
    ] as const;

    const stmt = db.prepare(
      "INSERT INTO collections (slug, name, description, hero_image, sort_order) VALUES (?, ?, ?, ?, ?)"
    );
    for (const c of collections) stmt.run(...c);
  }

  // Seed coupons
  const coupCount = db.prepare("SELECT COUNT(*) as c FROM coupons").get() as { c: number };
  if (coupCount.c === 0) {
    db.prepare(
      "INSERT INTO coupons (code, description, discount_type, value, min_order_paise, active, created_at) VALUES (?, ?, ?, ?, ?, 1, ?)"
    ).run("FIRSTLOOM", "Flat ₹750 off orders above ₹6,000 (non-stacking with tiered offer)", "flat_paise", 75000, 600000, now);
    db.prepare(
      "INSERT INTO coupons (code, description, discount_type, value, min_order_paise, active, created_at) VALUES (?, ?, ?, ?, ?, 1, ?)"
    ).run("FESTIVE18", "18% off bridal & trousseau orders above ₹15,000 (replaces tiered offer if higher)", "percent", 18, 1500000, now);
  }

  // Seed clearly labelled demo sarees using user's actual local assets
  const prodCount = db.prepare("SELECT COUNT(*) as c FROM products").get() as { c: number };
  if (prodCount.c === 0) {
    const seedProducts = [
      {
        slug: "madhuri-maroon-tissue-gota-saree",
        sku: "MR-TIS-001",
        name: "Madhuri Maroon Tissue Saree",
        subtitle: "Sample Saree 1 · Deep wine lustre with hand-beaded antique zari border",
        description:
          "Demo catalogue item. Crafted in a rich deep maroon tissue silk that catches warm temple lamp light effortlessly. Framed by a hand-finished antique gold zari and micro-sequin temple border, paired with a brocade-sleeve blouse piece.",
        fabric: "Tissue",
        weave: "Handloom Tissue",
        workType: "Zari & Hand Beading",
        colour: "Maroon",
        colourHex: "#6E1423",
        occasion: "Bridal & Reception",
        pricePaise: 1280000,
        salePricePaise: 1149000,
        weightGrams: 640,
        isFeatured: 1,
        isNewArrival: 1,
        isEntranceShowcase: 1,
        badge: "Sample 1",
        videoUrl: "/media/sample_1.mp4",
        stockQty: 3,
        salesCount: 0,
        images: [
          { url: "/media/saree-maroon.jpg", alt: "Madhuri Maroon Tissue Saree front drape" },
          { url: "/media/saree-crimson.jpg", alt: "Madhuri Maroon editorial styling view" },
        ],
        collections: ["all", "new-arrivals", "premium", "tissue", "bridal", "gota-patti", "under-15000", "offers"],
      },
      {
        slug: "sindoor-crimson-satin-katan-bridal-saree",
        sku: "MR-KAT-002",
        name: "Sindoor Crimson Satin Katan Saree",
        subtitle: "Sample Saree 2 · Vermilion bridal drape with woven gold pallu",
        description:
          "Demo catalogue item. An ode to auspicious ceremonies in luminous sindoor crimson. Woven on traditional katan warps with a supple satin finish and intricate temple zari border that drapes smoothly across long celebrations.",
        fabric: "Satin Katan",
        weave: "Banarasi Satin Katan",
        workType: "Woven Zari Border",
        colour: "Crimson Red",
        colourHex: "#8B1E24",
        occasion: "Bridal & Muhurtham",
        pricePaise: 1450000,
        salePricePaise: null,
        weightGrams: 720,
        isFeatured: 1,
        isNewArrival: 1,
        isEntranceShowcase: 1,
        badge: "Sample 2",
        videoUrl: "/media/sample_1.mp4",
        stockQty: 1, // One-of-a-kind piece — ideal for testing concurrency!
        salesCount: 0,
        images: [
          { url: "/media/saree-crimson.jpg", alt: "Sindoor Crimson Satin Katan Saree editorial portrait" },
          { url: "/media/saree-maroon.jpg", alt: "Close styling pairing in warm light" },
        ],
        collections: ["all", "new-arrivals", "satin", "satin-katan", "bridal", "under-15000", "offers"],
      },
      {
        slug: "neelambari-midnight-brocade-saree",
        sku: "MR-BRK-003",
        name: "Neelambari Midnight Brocade Saree",
        subtitle: "Sample Saree 3 · Deep navy silk with scalloped silver zari border",
        description:
          "Demo catalogue item. Midnight blue silk brocade adorned with antique silver floral jaal and a scalloped embroidered border. Fluid, regal and luminous under evening light — complete with a matching unstitched satin-silk blouse piece.",
        fabric: "Satin Silk",
        weave: "Silk Brocade",
        workType: "Silver Zari Scallop",
        colour: "Midnight Navy",
        colourHex: "#1D2A4A",
        occasion: "Reception & Evening",
        pricePaise: 980000,
        salePricePaise: 890000,
        weightGrams: 690,
        isFeatured: 1,
        isNewArrival: 1,
        isEntranceShowcase: 1,
        badge: "Sample 3",
        videoUrl: "/media/sample_2.mp4",
        stockQty: 4,
        salesCount: 0,
        images: [
          { url: "/media/saree-navy.jpg", alt: "Neelambari Midnight Brocade Saree drape" },
          { url: "/media/saree-maroon.jpg", alt: "Alternate festive palette styling" },
        ],
        collections: ["all", "new-arrivals", "satin", "satin-silk", "premium", "under-10000", "offers"],
      },
      {
        slug: "kalyani-paper-silk-zari-saree",
        sku: "MR-PAP-004",
        name: "Kalyani Paper Silk Zari Saree",
        subtitle: "Featherlight wine silk with subtle festive sparkle",
        description:
          "Demo catalogue item. Whisper-light paper silk suited for daytime temple visits and intimate celebrations. Woven cleanly with understated zari edge detailing and easy pleating.",
        fabric: "Paper Silk",
        weave: "Handloom Paper Silk",
        workType: "Zari Edging",
        colour: "Wine",
        colourHex: "#5B1826",
        occasion: "Festive & Temple",
        pricePaise: 485000,
        salePricePaise: 449000,
        weightGrams: 490,
        isFeatured: 1,
        isNewArrival: 1,
        isEntranceShowcase: 0,
        badge: "Under ₹5k",
        videoUrl: null,
        stockQty: 6,
        salesCount: 0,
        images: [{ url: "/media/saree-maroon.jpg", alt: "Kalyani Paper Silk Zari Saree" }],
        collections: ["all", "new-arrivals", "premium", "paper-silk", "under-5000", "under-7000", "offers"],
      },
      {
        slug: "vasanti-organza-silver-saree",
        sku: "MR-ORG-005",
        name: "Vasanti Organza Silver Saree",
        subtitle: "Crisp sheer drape with delicate floral zari work",
        description:
          "Demo catalogue item. Translucent organza with botanical silver zari motifs along the pleats and pallu, bringing effortless poise to summer weddings and morning rituals.",
        fabric: "Organza",
        weave: "Pure Silk Organza",
        workType: "Silver Zari Floral",
        colour: "Indigo",
        colourHex: "#233056",
        occasion: "Day Weddings",
        pricePaise: 685000,
        salePricePaise: null,
        weightGrams: 420,
        isFeatured: 0,
        isNewArrival: 1,
        isEntranceShowcase: 0,
        badge: "New",
        videoUrl: null,
        stockQty: 5,
        salesCount: 0,
        images: [{ url: "/media/saree-navy.jpg", alt: "Vasanti Organza Silver Saree" }],
        collections: ["all", "new-arrivals", "premium", "organza", "under-7000", "under-10000", "offers"],
      },
      {
        slug: "arundhati-kora-crimson-saree",
        sku: "MR-KOR-006",
        name: "Arundhati Kora Crimson Saree",
        subtitle: "Crisp silk-blend heritage weave with temple border",
        description:
          "Demo catalogue item. Classic kora weave balancing crisp structure with ceremonial colour. Ideal for pujas, festive gatherings and gifting across generations.",
        fabric: "Kora",
        weave: "Traditional Kora",
        workType: "Temple Border",
        colour: "Crimson Red",
        colourHex: "#9A2226",
        occasion: "Puja & Festive",
        pricePaise: 625000,
        salePricePaise: 575000,
        weightGrams: 540,
        isFeatured: 0,
        isNewArrival: 0,
        isEntranceShowcase: 0,
        badge: "Offer",
        videoUrl: null,
        stockQty: 4,
        salesCount: 0,
        images: [{ url: "/media/saree-crimson.jpg", alt: "Arundhati Kora Crimson Saree" }],
        collections: ["all", "premium", "kora", "under-7000", "under-10000", "offers"],
      },
      {
        slug: "devika-mashru-katan-saree",
        sku: "MR-MSH-007",
        name: "Devika Mashru Katan Saree",
        subtitle: "Jewel-toned comfort weave for long celebrations",
        description:
          "Demo catalogue item. Traditional mashru construction offering lustrous silk outward sheen and breathable comfort within — tailored for full-day ceremonies.",
        fabric: "Mashru Katan",
        weave: "Mashru Katan",
        workType: "Zari Buti",
        colour: "Maroon",
        colourHex: "#731A2B",
        occasion: "Festive & Family",
        pricePaise: 840000,
        salePricePaise: null,
        weightGrams: 610,
        isFeatured: 1,
        isNewArrival: 0,
        isEntranceShowcase: 0,
        badge: null,
        videoUrl: null,
        stockQty: 3,
        salesCount: 0,
        images: [{ url: "/media/saree-maroon.jpg", alt: "Devika Mashru Katan Saree" }],
        collections: ["all", "mashru", "mashru-katan", "under-10000", "under-15000", "offers"],
      },
      {
        slug: "rajeswari-crepe-silk-evening-saree",
        sku: "MR-CRP-008",
        name: "Rajeswari Crepe Silk Saree",
        subtitle: "Fluid midnight fall that travels effortlessly",
        description:
          "Demo catalogue item. Crepe silk valued for its graceful drape and crease resistance, accented by a shimmering metallic edge for effortless evening dressing.",
        fabric: "Crepe Silk",
        weave: "Pure Crepe Silk",
        workType: "Scallop Border",
        colour: "Midnight Navy",
        colourHex: "#1E2D52",
        occasion: "Evening & Travel",
        pricePaise: 760000,
        salePricePaise: null,
        weightGrams: 580,
        isFeatured: 0,
        isNewArrival: 1,
        isEntranceShowcase: 0,
        badge: "New",
        videoUrl: "/media/sample_2.mp4",
        stockQty: 4,
        salesCount: 0,
        images: [{ url: "/media/saree-navy.jpg", alt: "Rajeswari Crepe Silk Saree" }],
        collections: ["all", "new-arrivals", "crepe-silk", "under-10000", "under-15000", "offers"],
      },
      {
        slug: "chandra-dupion-festive-saree",
        sku: "MR-DUP-009",
        name: "Chandra Dupion Festive Saree",
        subtitle: "Textured festive silk with subtle gold weave",
        description:
          "Demo catalogue item. Richly slubbed dupion silk presenting organic lustre and structured pleats for weddings, Diwali and family milestones.",
        fabric: "Dupion",
        weave: "Dupion Silk",
        workType: "Woven Zari",
        colour: "Crimson Red",
        colourHex: "#8C212A",
        occasion: "Festive",
        pricePaise: 540000,
        salePricePaise: 495000,
        weightGrams: 630,
        isFeatured: 0,
        isNewArrival: 0,
        isEntranceShowcase: 0,
        badge: "Under ₹5k",
        videoUrl: null,
        stockQty: 5,
        salesCount: 0,
        images: [{ url: "/media/saree-crimson.jpg", alt: "Chandra Dupion Festive Saree" }],
        collections: ["all", "dupion", "under-5000", "under-7000", "offers"],
      },
      {
        slug: "padmavathi-gota-patti-bridal-saree",
        sku: "MR-GOT-010",
        name: "Padmavathi Gota Patti Bridal Saree",
        subtitle: "Hand-tacked metallic gota border on deep wine silk",
        description:
          "Demo catalogue item. Ceremonial deep maroon saree trimmed with artisan gota patti ribbon and delicate beadwork crafted to shimmer beside oil lamps.",
        fabric: "Gota Patti",
        weave: "Silk with Gota Craft",
        workType: "Gota Patti",
        colour: "Maroon",
        colourHex: "#691220",
        occasion: "Bridal & Festive",
        pricePaise: 1320000,
        salePricePaise: null,
        weightGrams: 710,
        isFeatured: 1,
        isNewArrival: 1,
        isEntranceShowcase: 0,
        badge: "Artisan",
        videoUrl: null,
        stockQty: 2,
        salesCount: 0,
        images: [{ url: "/media/saree-maroon.jpg", alt: "Padmavathi Gota Patti Bridal Saree" }],
        collections: ["all", "new-arrivals", "gota-patti", "bridal", "under-15000", "offers"],
      },
      {
        slug: "kanaka-mashru-crepe-saree",
        sku: "MR-MSC-011",
        name: "Kanaka Mashru Crepe Saree",
        subtitle: "Supple everyday luxury with restrained zari border",
        description:
          "Demo catalogue item. Blending the airy flow of crepe with the satin richness of mashru, styled in deep ceremonial crimson for versatile festive wear.",
        fabric: "Mashru Crepe",
        weave: "Mashru Crepe",
        workType: "Fine Zari Border",
        colour: "Crimson Red",
        colourHex: "#871F28",
        occasion: "Festive & Gifting",
        pricePaise: 695000,
        salePricePaise: null,
        weightGrams: 520,
        isFeatured: 0,
        isNewArrival: 0,
        isEntranceShowcase: 0,
        badge: null,
        videoUrl: null,
        stockQty: 0, // Sold-out demo item to test Notify Me state!
        salesCount: 0,
        images: [{ url: "/media/saree-crimson.jpg", alt: "Kanaka Mashru Crepe Saree" }],
        collections: ["all", "mashru", "mashru-crepe", "under-7000", "under-10000", "offers"],
      },
      {
        slug: "tarangini-satin-silk-brocade-saree",
        sku: "MR-SAT-012",
        name: "Tarangini Satin Silk Heirloom Saree",
        subtitle: "Made-to-order navy weave with antique silver border",
        description:
          "Demo catalogue item. Woven to order for patrons seeking extended pallu finishing or custom matching blouse lengths. Dispatch takes 10–12 working days.",
        fabric: "Satin Silk",
        weave: "Brocade Satin Silk",
        workType: "Silver Zari Jaal",
        colour: "Midnight Navy",
        colourHex: "#192647",
        occasion: "Reception & Bridal",
        pricePaise: 1620000,
        salePricePaise: null,
        weightGrams: 750,
        isFeatured: 1,
        isNewArrival: 1,
        isEntranceShowcase: 0,
        badge: "Made to order",
        videoUrl: "/media/sample_2.mp4",
        stockQty: 5,
        salesCount: 0,
        images: [{ url: "/media/saree-navy.jpg", alt: "Tarangini Satin Silk Heirloom Saree" }],
        collections: ["all", "new-arrivals", "satin", "satin-silk", "bridal", "offers"],
      },
      {
        slug: "rudrani-handloom-red-jamdani-saree",
        sku: "MR-RED-013",
        name: "Rudrani Handloom Red Jamdani Saree",
        subtitle: "Sample Model Saree · Woven vermilion motif drape with antique temple bangles styling",
        description:
          "Demo catalogue item. Deep ceremonial red handloom saree featuring geometric woven motifs throughout the body and pallu. Soft, breathable drape tailored for pujas, weddings and heirloom gifting.",
        fabric: "Satin Katan",
        weave: "Handloom Jamdani",
        workType: "Woven Motif",
        colour: "Crimson Red",
        colourHex: "#9B111E",
        occasion: "Bridal & Festive",
        pricePaise: 1180000,
        salePricePaise: 1050000,
        weightGrams: 610,
        isFeatured: 1,
        isNewArrival: 1,
        isEntranceShowcase: 0,
        badge: "New",
        videoUrl: "/media/sample_1.mp4",
        stockQty: 3,
        salesCount: 0,
        images: [
          { url: "/media/saree-red-model.jpg", alt: "Rudrani Handloom Red Jamdani Saree model close-up" },
          { url: "/media/saree-collection-table.jpg", alt: "Jewel-toned festive loom palette" },
        ],
        collections: ["all", "new-arrivals", "satin", "satin-katan", "bridal", "under-15000", "offers"],
      },
      {
        slug: "mayuri-peacock-teal-floral-zari-saree",
        sku: "MR-TEL-014",
        name: "Mayuri Peacock Teal Floral Zari Saree",
        subtitle: "Sample Model Saree · Rich peacock teal silk with antique gold floral jaal & tassel pallu",
        description:
          "Demo catalogue item. Luminous peacock teal silk woven with antique gold botanical vines, a classic wide zari border and hand-knotted tassels on the pallu. Complete with matching unstitched blouse piece.",
        fabric: "Organza",
        weave: "Floral Zari Silk",
        workType: "Antique Gold Zari",
        colour: "Midnight Navy",
        colourHex: "#0E5259",
        occasion: "Reception & Festive",
        pricePaise: 1360000,
        salePricePaise: 1220000,
        weightGrams: 670,
        isFeatured: 1,
        isNewArrival: 1,
        isEntranceShowcase: 0,
        badge: "Featured",
        videoUrl: "/media/sample_2.mp4",
        stockQty: 2,
        salesCount: 0,
        images: [
          { url: "/media/saree-teal-gold.jpg", alt: "Mayuri Peacock Teal Floral Zari Saree flatlay" },
          { url: "/media/saree-collection-table.jpg", alt: "Curated silk sarees comparison" },
        ],
        collections: ["all", "new-arrivals", "premium", "organza", "under-15000", "offers"],
      },
    ];

    const insertProduct = db.prepare(`
      INSERT INTO products (
        slug, sku, name, subtitle, description, fabric, weave, work_type, colour, colour_hex,
        occasion, price_paise, sale_price_paise, hsn_code, tax_rate_percent, saree_length,
        blouse_details, weight_grams, wash_care, origin, dispatch_estimate, made_to_order,
        is_featured, is_new_arrival, is_entrance_showcase, badge, video_url, published,
        sales_count, created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, '5007', 5, '5.5 metres',
        '0.8 metre unstitched matching blouse piece', ?, 'Dry clean only. Store wrapped in unbleached muslin.',
        'India', ?, ?, ?, ?, ?, ?, ?, 1, ?, ?, ?)
    `);

    const insertImg = db.prepare(
      "INSERT INTO product_images (product_id, url, alt, sort_order) VALUES (?, ?, ?, ?)"
    );
    const insertInv = db.prepare(
      "INSERT INTO inventory (product_id, stock_qty, reserved_qty, updated_at) VALUES (?, ?, 0, ?)"
    );
    const insertMovement = db.prepare(
      "INSERT INTO stock_movements (product_id, delta_qty, reason, actor, created_at) VALUES (?, ?, 'initial_seed', 'system', ?)"
    );
    const findCol = db.prepare("SELECT id FROM collections WHERE slug = ?");
    const linkCol = db.prepare(
      "INSERT OR IGNORE INTO collection_products (collection_id, product_id) VALUES (?, ?)"
    );

    for (const p of seedProducts) {
      const isMto = p.badge === "Made to order" ? 1 : 0;
      const res = insertProduct.run(
        p.slug,
        p.sku,
        p.name,
        p.subtitle,
        p.description,
        p.fabric,
        p.weave,
        p.workType,
        p.colour,
        p.colourHex,
        p.occasion,
        p.pricePaise,
        p.salePricePaise,
        p.weightGrams,
        isMto ? "10–12 working days (woven to order)" : "3–4 working days",
        isMto,
        p.isFeatured,
        p.isNewArrival,
        p.isEntranceShowcase,
        p.badge,
        p.videoUrl,
        p.salesCount,
        now,
        now
      );
      const productId = Number(res.lastInsertRowid);
      p.images.forEach((img, idx) => insertImg.run(productId, img.url, img.alt, idx));
      insertInv.run(productId, p.stockQty, now);
      if (p.stockQty > 0) insertMovement.run(productId, p.stockQty, now);
      for (const slug of p.collections) {
        const col = findCol.get(slug) as { id: number } | undefined;
        if (col) linkCol.run(col.id, productId);
      }
    }
  }
}

export function getStoreSettings(): StoreSettings {
  const db = getDb();
  const row = db.prepare("SELECT value_json FROM settings WHERE key = 'store'").get() as
    | { value_json: string }
    | undefined;
  if (!row) return DEFAULT_STORE_SETTINGS;
  try {
    const parsed = JSON.parse(row.value_json);
    return {
      ...DEFAULT_STORE_SETTINGS,
      ...parsed,
      entrance: { ...DEFAULT_STORE_SETTINGS.entrance, ...(parsed.entrance || {}) },
      offers: { ...DEFAULT_STORE_SETTINGS.offers, ...(parsed.offers || {}) },
      shipping: { ...DEFAULT_STORE_SETTINGS.shipping, ...(parsed.shipping || {}) },
    };
  } catch {
    return DEFAULT_STORE_SETTINGS;
  }
}

export function saveStoreSettings(settings: StoreSettings, actorLabel = "owner"): StoreSettings {
  const db = getDb();
  const now = new Date().toISOString();
  db.prepare(
    "INSERT INTO settings (key, value_json, updated_at) VALUES ('store', ?, ?) ON CONFLICT(key) DO UPDATE SET value_json = excluded.value_json, updated_at = excluded.updated_at"
  ).run(JSON.stringify(settings), now);
  logAudit(null, actorLabel, "update_settings", "settings", "store", { brandName: settings.brandName });
  return settings;
}

/**
 * Automatically releases any expired stock reservations inside an ACID transaction.
 * Called opportunistically on checkout/inventory reads & writes (and by background worker in prod).
 */
export function releaseExpiredReservations(): number {
  const db = getDb();
  const now = new Date().toISOString();
  let released = 0;

  db.exec("BEGIN IMMEDIATE");
  try {
    const expired = db
      .prepare(
        "SELECT id, order_id, product_id, qty FROM stock_reservations WHERE status = 'active' AND expires_at <= ?"
      )
      .all(now) as Array<{ id: number; order_id: number; product_id: number; qty: number }>;

    if (expired.length > 0) {
      const updRes = db.prepare("UPDATE stock_reservations SET status = 'expired' WHERE id = ?");
      const updInv = db.prepare(
        "UPDATE inventory SET reserved_qty = MAX(0, reserved_qty - ?), updated_at = ? WHERE product_id = ?"
      );
      const updOrder = db.prepare(
        "UPDATE orders SET status = 'cancelled', notes = COALESCE(notes || ' | ', '') || 'Reservation expired', updated_at = ? WHERE id = ? AND status = 'pending_payment'"
      );
      const logMove = db.prepare(
        "INSERT INTO stock_movements (product_id, delta_qty, reason, ref_order_id, actor, created_at) VALUES (?, ?, 'reservation_expired', ?, 'sweeper', ?)"
      );

      for (const r of expired) {
        updRes.run(r.id);
        updInv.run(r.qty, now, r.product_id);
        updOrder.run(now, r.order_id);
        logMove.run(r.product_id, r.qty, r.order_id, now);
        released += 1;
      }
    }
    db.exec("COMMIT");
  } catch (err) {
    db.exec("ROLLBACK");
    throw err;
  }
  return released;
}

export function hydrateProduct(row: Record<string, unknown>): Product {
  const db = getDb();
  const id = Number(row.id);
  const images = (
    db
      .prepare("SELECT id, url, alt, sort_order as sortOrder FROM product_images WHERE product_id = ? ORDER BY sort_order ASC, id ASC")
      .all(id) as Array<{ id: number; url: string; alt: string; sortOrder: number }>
  ).map((img) => ({
    id: Number(img.id),
    url: String(img.url),
    alt: String(img.alt || ""),
    sortOrder: Number(img.sortOrder ?? 0),
  }));

  const cols = (
    db
      .prepare(
        "SELECT c.slug FROM collections c JOIN collection_products cp ON cp.collection_id = c.id WHERE cp.product_id = ?"
      )
      .all(id) as Array<{ slug: string }>
  ).map((c) => String(c.slug));

  const stockQty = Number(row.stock_qty ?? 0);
  const reservedQty = Number(row.reserved_qty ?? 0);

  return {
    id,
    slug: String(row.slug),
    sku: String(row.sku),
    name: String(row.name),
    subtitle: String(row.subtitle || ""),
    description: String(row.description || ""),
    fabric: String(row.fabric),
    weave: String(row.weave),
    workType: String(row.work_type),
    colour: String(row.colour),
    colourHex: String(row.colour_hex || "#6E1423"),
    occasion: String(row.occasion),
    pricePaise: Number(row.price_paise),
    salePricePaise: row.sale_price_paise === null || row.sale_price_paise === undefined ? null : Number(row.sale_price_paise),
    hsnCode: String(row.hsn_code || "5007"),
    taxRatePercent: Number(row.tax_rate_percent ?? 5),
    sareeLength: String(row.saree_length),
    blouseDetails: String(row.blouse_details),
    weightGrams: Number(row.weight_grams),
    washCare: String(row.wash_care),
    origin: String(row.origin),
    dispatchEstimate: String(row.dispatch_estimate),
    madeToOrder: Boolean(row.made_to_order),
    isFeatured: Boolean(row.is_featured),
    isNewArrival: Boolean(row.is_new_arrival),
    isEntranceShowcase: Boolean(row.is_entrance_showcase),
    badge: row.badge ? String(row.badge) : null,
    videoUrl: row.video_url ? String(row.video_url) : null,
    published: Boolean(row.published),
    salesCount: Number(row.sales_count ?? 0),
    stockQty,
    reservedQty,
    availableQty: Math.max(0, stockQty - reservedQty),
    images,
    collections: cols,
    createdAt: String(row.created_at),
  };
}

export function listProducts(filters?: {
  collection?: string;
  fabric?: string;
  colour?: string;
  occasion?: string;
  workType?: string;
  inStockOnly?: boolean;
  maxPricePaise?: number;
  minPricePaise?: number;
  search?: string;
  sort?: string;
  includeUnpublished?: boolean;
  limit?: number;
  offset?: number;
  entranceOnly?: boolean;
}): { items: Product[]; total: number } {
  releaseExpiredReservations();
  const db = getDb();
  const where: string[] = [];
  const params: (string | number)[] = [];

  if (!filters?.includeUnpublished) {
    where.push("p.published = 1");
  }
  if (filters?.entranceOnly) {
    where.push("p.is_entrance_showcase = 1");
  }
  if (filters?.collection && filters.collection !== "all") {
    where.push(
      "EXISTS (SELECT 1 FROM collection_products cp JOIN collections c ON c.id = cp.collection_id WHERE cp.product_id = p.id AND c.slug = ?)"
    );
    params.push(filters.collection);
  }
  if (filters?.fabric) {
    where.push("LOWER(p.fabric) = LOWER(?)");
    params.push(filters.fabric);
  }
  if (filters?.colour) {
    where.push("LOWER(p.colour) = LOWER(?)");
    params.push(filters.colour);
  }
  if (filters?.occasion) {
    where.push("LOWER(p.occasion) LIKE LOWER(?)");
    params.push(`%${filters.occasion}%`);
  }
  if (filters?.workType) {
    where.push("LOWER(p.work_type) LIKE LOWER(?)");
    params.push(`%${filters.workType}%`);
  }
  if (filters?.inStockOnly) {
    where.push("(i.stock_qty - i.reserved_qty) > 0");
  }
  if (filters?.maxPricePaise !== undefined) {
    where.push("COALESCE(p.sale_price_paise, p.price_paise) <= ?");
    params.push(filters.maxPricePaise);
  }
  if (filters?.minPricePaise !== undefined) {
    where.push("COALESCE(p.sale_price_paise, p.price_paise) >= ?");
    params.push(filters.minPricePaise);
  }
  if (filters?.search && filters.search.trim()) {
    const q = `%${filters.search.trim()}%`;
    where.push(
      "(p.name LIKE ? OR p.fabric LIKE ? OR p.colour LIKE ? OR p.weave LIKE ? OR p.work_type LIKE ? OR p.sku LIKE ? OR p.description LIKE ?)"
    );
    params.push(q, q, q, q, q, q, q);
  }

  const whereSql = where.length ? `WHERE ${where.join(" AND ")}` : "";
  let orderSql = "ORDER BY p.is_entrance_showcase DESC, p.is_featured DESC, p.id DESC";
  switch (filters?.sort) {
    case "price_asc":
      orderSql = "ORDER BY COALESCE(p.sale_price_paise, p.price_paise) ASC";
      break;
    case "price_desc":
      orderSql = "ORDER BY COALESCE(p.sale_price_paise, p.price_paise) DESC";
      break;
    case "newest":
      orderSql = "ORDER BY p.created_at DESC, p.id DESC";
      break;
    case "best_selling":
      orderSql = "ORDER BY p.sales_count DESC, p.is_featured DESC, p.id ASC";
      break;
    default:
      break;
  }

  const totalRow = db
    .prepare(`SELECT COUNT(*) as total FROM products p LEFT JOIN inventory i ON i.product_id = p.id ${whereSql}`)
    .get(...params) as { total: number };

  const limit = Math.min(Math.max(filters?.limit ?? 24, 1), 100);
  const offset = Math.max(filters?.offset ?? 0, 0);

  const rows = db
    .prepare(
      `SELECT p.*, COALESCE(i.stock_qty, 0) as stock_qty, COALESCE(i.reserved_qty, 0) as reserved_qty
       FROM products p
       LEFT JOIN inventory i ON i.product_id = p.id
       ${whereSql} ${orderSql} LIMIT ? OFFSET ?`
    )
    .all(...params, limit, offset) as Array<Record<string, unknown>>;

  return {
    items: rows.map(hydrateProduct),
    total: Number(totalRow.total),
  };
}

export function getProductBySlug(slug: string): Product | null {
  releaseExpiredReservations();
  const db = getDb();
  const row = db
    .prepare(
      `SELECT p.*, COALESCE(i.stock_qty, 0) as stock_qty, COALESCE(i.reserved_qty, 0) as reserved_qty
       FROM products p LEFT JOIN inventory i ON i.product_id = p.id
       WHERE p.slug = ?`
    )
    .get(slug) as Record<string, unknown> | undefined;
  return row ? hydrateProduct(row) : null;
}

export function getProductById(id: number): Product | null {
  releaseExpiredReservations();
  const db = getDb();
  const row = db
    .prepare(
      `SELECT p.*, COALESCE(i.stock_qty, 0) as stock_qty, COALESCE(i.reserved_qty, 0) as reserved_qty
       FROM products p LEFT JOIN inventory i ON i.product_id = p.id
       WHERE p.id = ?`
    )
    .get(id) as Record<string, unknown> | undefined;
  return row ? hydrateProduct(row) : null;
}

export function getProductReviews(productId: number): ReviewRecord[] {
  const db = getDb();
  const rows = db
    .prepare(
      "SELECT id, product_id, user_name, rating, comment, verified_purchase, created_at FROM reviews WHERE product_id = ? ORDER BY created_at DESC"
    )
    .all(productId) as Array<Record<string, unknown>>;
  return rows.map((r) => ({
    id: Number(r.id),
    productId: Number(r.product_id),
    userName: String(r.user_name),
    rating: Number(r.rating),
    comment: String(r.comment),
    verifiedPurchase: Boolean(r.verified_purchase),
    createdAt: String(r.created_at),
  }));
}

export function getOrderById(idOrNumber: number | string): OrderRecord | null {
  const db = getDb();
  const row =
    typeof idOrNumber === "number"
      ? (db.prepare("SELECT * FROM orders WHERE id = ?").get(idOrNumber) as Record<string, unknown> | undefined)
      : (db
          .prepare("SELECT * FROM orders WHERE order_number = ? OR id = ?")
          .get(String(idOrNumber), Number(idOrNumber) || -1) as Record<string, unknown> | undefined);

  if (!row) return null;
  const orderId = Number(row.id);
  const items = db
    .prepare("SELECT * FROM order_items WHERE order_id = ? ORDER BY id ASC")
    .all(orderId) as Array<Record<string, unknown>>;

  return {
    id: orderId,
    orderNumber: String(row.order_number),
    idempotencyKey: String(row.idempotency_key),
    userId: row.user_id === null ? null : Number(row.user_id),
    guestEmail: row.guest_email ? String(row.guest_email) : null,
    guestPhone: row.guest_phone ? String(row.guest_phone) : null,
    customerName: String(row.customer_name),
    status: String(row.status) as OrderStatus,
    country: String(row.country),
    state: String(row.state),
    city: String(row.city),
    pincode: String(row.pincode),
    addressLine1: String(row.address_line1),
    addressLine2: String(row.address_line2 || ""),
    subtotalPaise: Number(row.subtotal_paise),
    addonsTotalPaise: Number(row.addons_total_paise),
    discountPaise: Number(row.discount_paise),
    couponCode: row.coupon_code ? String(row.coupon_code) : null,
    shippingPaise: Number(row.shipping_paise),
    taxPaise: Number(row.tax_paise),
    grandTotalPaise: Number(row.grand_total_paise),
    currency: String(row.currency || "INR"),
    razorpayOrderId: row.razorpay_order_id ? String(row.razorpay_order_id) : null,
    razorpayPaymentId: row.razorpay_payment_id ? String(row.razorpay_payment_id) : null,
    reservationExpiresAt: row.reservation_expires_at ? String(row.reservation_expires_at) : null,
    trackingNumber: row.tracking_number ? String(row.tracking_number) : null,
    courierName: row.courier_name ? String(row.courier_name) : null,
    notes: row.notes ? String(row.notes) : null,
    createdAt: String(row.created_at),
    updatedAt: String(row.updated_at),
    items: items.map((it) => ({
      id: Number(it.id),
      productId: Number(it.product_id),
      sku: String(it.sku),
      nameSnapshot: String(it.name_snapshot),
      unitPricePaise: Number(it.unit_price_paise),
      qty: Number(it.qty),
      addonsJson: String(it.addons_json || "{}"),
      addonsPaise: Number(it.addons_paise || 0),
      taxRatePercent: Number(it.tax_rate_percent || 5),
      hsnCode: String(it.hsn_code || "5007"),
      imageUrl: String(it.image_url || "/media/saree-maroon.jpg"),
      lineTotalPaise: Number(it.line_total_paise),
    })),
  };
}

export function generateOrderNumber(): string {
  const datePart = new Date().toISOString().slice(2, 10).replace(/-/g, "");
  const rand = crypto.randomBytes(3).toString("hex").toUpperCase();
  return `MR-${datePart}-${rand}`;
}

export function logAudit(
  actorId: number | null,
  actorLabel: string,
  action: string,
  entityType: string,
  entityId: string | number,
  details: Record<string, unknown> = {}
) {
  try {
    const db = getDb();
    db.prepare(
      "INSERT INTO audit_logs (actor_id, actor_label, action, entity_type, entity_id, details_json, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)"
    ).run(actorId, actorLabel, action, entityType, String(entityId), JSON.stringify(details), new Date().toISOString());
  } catch {
    // Non-fatal in case called during shutdown
  }
}

export function parseAddons(raw: string | undefined | null): AddonSelection {
  if (!raw) return {};
  try {
    return JSON.parse(raw) as AddonSelection;
  } catch {
    return {};
  }
}
