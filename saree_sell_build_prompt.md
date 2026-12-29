# Master build prompt: production saree e-commerce store

**How to use:** fill in the `{{...}}` values, save this file in an empty repository, and tell your coding agent: "Read SAREE_STORE_BUILD_PROMPT.md and start Phase 0." Run one phase at a time and test it before the next.

| Value | Yours |
|---|---|
| `{{BRAND}}` | |
| `{{DOMAIN}}` | |
| `{{CITY_AND_ADDRESS}}` | |
| `{{SUPPORT_PHONE}}` / `{{SUPPORT_EMAIL}}` | |
| `{{GSTIN}}` | |

**Before you start,** copy these files into `assets/source/`:

| File | Used for |
|---|---|
| `Lord_perumal.jpg` | Entrance background |
| `sample_1` (video) | Entrance, first scroll scene |
| `sample_2` (video) | Entrance, second scroll scene |
| `992340099165537199` (image) | Sample saree 1 |
| `1120833426035284579` (image) | Sample saree 2 |
| `download (1)` (image) | Sample saree 3 |

Match files by name whatever the extension. If one is missing or unreadable, say so and use a clearly labelled placeholder. Keep originals unchanged and put optimised copies in `public/media/`. Treat the samples as demo content: before launch, replace every image and video that we do not own or have permission to use.

---

## 1. Role and goal

You are a senior full-stack engineer and product designer. Build **{{BRAND}}**, a production-ready online saree store for India with international orders. It must be elegant, fast, mobile-first, easy for a non-technical shop owner to run, and safe with many shoppers buying at once.

This is a single-seller store with many customers and several staff. It is not a multi-vendor marketplace.

The information architecture follows the pattern of zairahmr.com: fabric-led menus, price-band shopping, a bridal edit, tiered offers, new arrivals, best sellers and trust sections. Use it for structure only. Create an original name, logo, visual design, copy and policies. Never copy or hotlink its images or text.

## 2. Working rules

- Work in the phases in section 12. After each, run tests, report what works and what doesn't, and wait for approval.
- Use the latest stable versions and check the official docs for payment, auth and framework APIs.
- No fake reviews, fake "only 2 left" counters or invented testimonials.
- No secrets in code. Provide `.env.example`.
- Money is stored as integer paise. Times are stored in UTC and shown in IST.
- The server calculates every price, discount, tax and shipping charge. Never trust the browser.
- Ask me when a business rule is unclear.

## 3. Stack

| Layer | Choice |
|---|---|
| Storefront and admin UI | Next.js (App Router), TypeScript, Tailwind CSS, shadcn/ui |
| API | FastAPI, Pydantic, SQLAlchemy, Alembic |
| Database | PostgreSQL (full-text and trigram search to start) |
| Cache, rate limits, job queue | Redis with a background worker |
| Media | S3-compatible storage with CDN and image resizing |
| Payments | Razorpay (UPI, cards, net banking), optional COD |
| Shipping | Shiprocket, behind an adapter |
| Messaging | Transactional email and SMS/WhatsApp, behind adapters |
| Deploy | Docker Compose locally; managed database and containers in production; GitHub Actions |

## 4. Architecture

```mermaid
flowchart LR
  U[Shoppers and staff] --> CDN[CDN and WAF]
  CDN --> WEB[Next.js storefront and admin]
  WEB --> API[FastAPI modular monolith]
  API --> DB[(PostgreSQL)]
  API --> R[(Redis)]
  R --> W[Worker]
  API --> S3[(Media storage)]
  API <--> PAY[Razorpay]
  W --> SHIP[Shiprocket]
  W --> MSG[Email / WhatsApp / SMS]
  W --> DB
```

API modules: `auth`, `catalog`, `inventory`, `cart`, `pricing`, `checkout`, `orders`, `payments`, `shipping`, `content`, `reviews`, `admin`, `notifications`. Modules talk through service interfaces. API instances are stateless so they can scale horizontally. Do not use microservices.

## 5. Site map

**Header:** announcement bar, logo, mega menu, search, account, wishlist, cart. Bottom navigation on mobile.

**Menu (editable from admin):** New Arrivals; Premium (Paper Silk, Organza, Tissue, Kora); Satin (Satin Silk, Satin Katan); Mashru (Crepe, Katan); Bridal; Crepe Silk; Dupion; Gota Patti; Shop by Price (under ₹5,000 / 7,000 / 10,000 / 15,000); Offers.

**Home, in order:** the entrance experience (section 5A); shop by fabric tiles; premium edit; new arrivals; best sellers (computed from real sales); customer photos (with permission); weaving story; stores with directions; FAQ; trust strip; newsletter; footer.

**Pages:** collection, search, product, cart, checkout, order success, order tracking, account (profile, addresses, orders, wishlist, returns), about, contact, blog, stores, privacy, terms, shipping, returns and refunds, grievance contact, 404.

## 5A. Entrance experience (home page)

A calm, temple-inspired welcome that leads into the shop as the visitor scrolls.

**Scene 1: Darshan**
- Full-screen `Lord_perumal.jpg` as the background.
- The face and full form stay clearly visible on phone and desktop. Set a focal point for each screen size. If the image does not fit, show it whole on a deep maroon surround instead of cropping it.
- Brand name, a one-line welcome and a "Scroll to enter" cue sit in clear space below or beside the figure, never over it.
- No prices, offer banners, buttons or popups on top of the image. Do not use it as a loader, watermark or backdrop behind products.
- Motion is limited to a slow fade-in and a soft warm glow around the edges.

**Scene 2: `sample_1` video**
- Scrolling down brings in the video with a gentle cross-fade and a slight upward reveal, like doors opening onto the collection.
- One short line of editable text.

**Scene 3: `sample_2` video**
- Same transition, followed by a "Shop the collection" button.

**Scene 4: Sample saree showcase**
- The three sample images as large 4:5 cards that reveal one after another, each linking to a demo product.
- The normal home sections continue below.

**Behaviour**
- Use native scrolling with sticky sections. Never lock or hijack the scroll.
- A "Skip to shop" button and the header are reachable from the start.
- Play the full entrance once per session; returning visitors see a compact version. Direct links to products and collections bypass it.
- Videos: muted, `autoplay`, `playsInline`, looped, with a poster image and a pause control. Load each only as it nears the screen and pause it off screen. Provide MP4 and WebM, aiming for under 4 MB each at mobile size.
- With reduced motion or data saver on, show still posters with no animation.
- Preload only the Scene 1 image, served as responsive AVIF/WebP. It must meet the LCP target in section 11.
- Admin can replace the image, videos, text and order, or switch the entrance off, without code.

**Done when:** it scrolls smoothly on a mid-range Android phone and iPhone, the figure is never cropped or covered, and Skip works by touch and keyboard.

## 6. Customer features

- **Collections:** filters for fabric, colour, price, occasion, work type, availability; sort by newest, price, best selling; filters kept in the URL; pagination.
- **Product card:** primary image, second image on hover, name, price, sale price, badge, wishlist, quick add.
- **Product page:** zoomable gallery and video; SKU; price with tax note; fabric, weave, work, colour, saree length, blouse piece details, weight, wash care, country of origin; add-ons (fall and pico, blouse stitching with measurements, dyeing); dispatch estimate; pincode check; sticky buy button; WhatsApp enquiry; share; related sarees; reviews from verified buyers only.
- **Cart:** guest cart that merges on login; offer progress message ("add 1 more for 12% off"); stock recheck.
- **Checkout:** one page; guest or phone/email OTP; address with pincode autofill; coupon; clear breakdown; GST invoice.
- **After purchase:** email and WhatsApp updates (with consent), tracking, return request with photo and unboxing video upload.

## 6A. Design system and screen states

| Token | Value | Use |
|---|---|---|
| Ivory | `#FAF6EF` | Page background |
| Charcoal | `#1F1B18` | Text |
| Maroon | `#6E1423` | Buttons, header accents, entrance surround |
| Temple gold | `#B8913A` | Thin borders and dividers, not body text |
| Leaf green | `#2F5D46` | Success messages |

- Headings in Cormorant Garamond, body in Inter, at least 16 px on mobile. Use an 8 px spacing grid and 44 px touch targets.
- Product grid: 2 columns on phones, 3 on tablets, 4 on desktop.
- Product page on mobile: swipe gallery, name and price, add-ons, buy bar, then details in accordions. On desktop: gallery left, sticky details right.
- Design every state: loading skeleton, empty cart, no search results (suggest collections), sold out (offer "notify me"), reservation expired, payment failed (retry without losing the cart), offline and 404.
- Use clear, warm English. Keep all text in translation files so Tamil and Hindi can be added later.

## 7. Admin panel

- Roles: owner, manager, catalog editor, order packer, support. Enforce permissions on the server. Require 2FA for staff and keep an audit log.
- Add a saree in under 2 minutes from a phone: photos, details, price, stock, publish. Bulk CSV import and export.
- Manage collections, menu, banners, offers, coupons, pages and FAQs without code.
- Order board: paid, processing, finishing, packed, shipped, delivered, cancelled, return, refunded. Print invoices and packing slips; refunds.
- Dashboard: sales, orders, average order value, top products, low stock, abandoned carts, failed payments.

## 8. Business rules (all editable in admin)

- Offer: 10% off 1–2 sarees, 12% off 3–4, 15% off 5 or more. Define whether coupons stack (default: no).
- Free shipping in India. International charges by country and weight.
- Dispatch in 3–4 working days; dyeing adds 3–5; made-to-order shows its own estimate.
- Delivery after dispatch: India 5–7 business days, international 8–15.
- Returns or exchanges only for damaged, defective or wrong items. Window: `{{RETURN_WINDOW}}`.

## 9. Data model

`users, roles, sessions, addresses, products, product_images, fabrics, colours, collections, collection_products, addons, inventory, stock_reservations, stock_movements, carts, cart_items, wishlists, coupons, offer_rules, orders, order_items, payments, webhook_events, refunds, shipments, returns, reviews, pages, banners, menus, notifications, audit_logs`

Use foreign keys, unique constraints (SKU, payment id, webhook event id) and indexes for filter fields. Order items keep a snapshot of name, price and tax at purchase time.

**Core API (all under `/api/v1`)**

| Area | Endpoints |
|---|---|
| Auth | `POST /auth/otp/request`, `POST /auth/otp/verify`, `POST /auth/logout` |
| Catalog | `GET /products`, `GET /products/{slug}`, `GET /collections/{slug}`, `GET /search` |
| Cart | `GET /cart`, `POST /cart/items`, `PATCH /cart/items/{id}`, `DELETE /cart/items/{id}` |
| Checkout | `POST /checkout/quote`, `POST /checkout/reserve`, `POST /orders` |
| Payments | `POST /payments/verify`, `POST /webhooks/razorpay` |
| Orders | `GET /orders`, `GET /orders/{id}`, `POST /orders/{id}/returns` |
| Admin | CRUD under `/admin` for products, media, content, offers, orders and users |

Return errors in one consistent format and paginate every list.

**Analytics events:** `entrance_skipped`, `entrance_completed`, `view_item`, `search`, `add_to_cart`, `begin_checkout`, `payment_failed`, `purchase`. Send no personal data, and respect consent.

## 10. Concurrency and payment safety (critical)

Many sarees are one of a kind.

1. At checkout, lock the inventory row in a transaction and create a reservation that expires in 15 minutes. Available stock can never go below zero.
2. Create the order as `pending_payment` with an idempotency key.
3. Verify the payment signature on the server. Treat the verified webhook as the source of truth, and check amount and currency.
4. Process each webhook only once.
5. A worker releases expired reservations and reconciles pending payments.
6. If payment arrives after stock is gone, flag the order, refund it and notify the customer and staff.

**Required test:** 100 simultaneous attempts to buy the last piece produce exactly one successful order.

## 11. Quality bar

- **Design:** editorial and premium. Ivory background, charcoal text, one deep jewel accent, gold used sparingly; serif headings, clean sans body; large 4:5 product photos; restrained motion.
- **Performance:** on mobile, LCP under 2.5 s, INP under 200 ms, CLS under 0.1. Server-render catalog pages and lazy-load images.
- **Load:** 1,000 concurrent browsers and 100 concurrent checkouts; p95 API reads under 300 ms. Prove it with k6.
- **Security:** OWASP Top 10, HttpOnly secure cookies, CSRF protection, OTP and login rate limits, upload validation, security headers. Never store card data.
- **Accessibility:** WCAG 2.2 AA.
- **SEO:** clean URLs, metadata, Product and Breadcrumb structured data, sitemap, robots.txt, redirects when a slug changes.
- **India compliance:** pages and fields needed under the Consumer Protection (E-Commerce) Rules, data protection (DPDP) consent and deletion requests, and GST invoicing. Leave tax rates and HSN codes configurable and list what a CA or lawyer must confirm.
- **Operations:** structured logs, error tracking, uptime alerts, daily backups with a tested restore.

## 12. Phases and "done when"

| Phase | Build | Done when |
|---|---|---|
| 0 | Plan, repo layout, data model, API list, wireframes | I approve them |
| 1 | Docker setup, CI, database, auth, roles | Login and permissions tests pass |
| 2 | Catalog, media, admin product management | I can publish a saree from my phone |
| 3 | Entrance experience, home, menu, collections, filters, search, product page | Section 5A checks, mobile layout and speed targets pass |
| 4 | Cart, offers, coupons, checkout, reservations | Price tests and last-piece test pass |
| 5 | Razorpay, orders, invoices, notifications | Success, failure, duplicate webhook and refund pass in test mode |
| 6 | Shipping, tracking, returns, account | One order completes the full cycle |
| 7 | Content pages, SEO, analytics, dashboard | Audit passes |
| 8 | Security review, load test, backups, deploy | Staging sign-off, then launch |

## 13. Deliverables

Working code, migrations, clearly labelled demo data with placeholder images, unit, integration and Playwright tests, API docs, `.env.example`, README, deployment and rollback guide, and a plain-language admin manual.

**Start with Phase 0 only. Show the plan and your questions before writing application code.**