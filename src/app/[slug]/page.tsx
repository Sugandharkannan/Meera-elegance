import React from "react";
import { notFound } from "next/navigation";
import Link from "next/link";
import { getStoreSettings } from "@/lib/db";

const PAGES: Record<string, { title: string; subtitle: string; body: (brand: string, addr: string, email: string, phone: string, gstin: string, ret: string) => string[] }> = {
  about: {
    title: "Our Story",
    subtitle: "Single-seller saree house rooted in South Indian temple craft.",
    body: (b) => [
      `${b} is a demo single-seller online saree store built around unhurried drape, honest fabric provenance and calm editorial design.`,
      "Every saree is curated, photographed, quality-checked and packed directly under one roof — never drop-shipped through anonymous third-party marketplace vendors.",
      "Replace this demo narrative with your own family weaving lineage, weaver partnerships and flagship history before launch.",
    ],
  },
  contact: {
    title: "Contact & Appointments",
    subtitle: "Personal styling, bridal consultations and video drape walkthroughs.",
    body: (_b, addr, email, phone) => [
      `Flagship House: ${addr}`,
      `Telephone / WhatsApp: ${phone}`,
      `Email: ${email}`,
      "Hours: Tuesday to Sunday, 10:30 AM – 8:00 PM IST.",
    ],
  },
  stores: {
    title: "Flagship House",
    subtitle: "Experience weaves in natural daylight.",
    body: (_b, addr, _e, phone) => [
      `Visit us at: ${addr}`,
      `Private bridal and video draping sessions can be scheduled via ${phone}.`,
      "International patrons may book a live WhatsApp walkthrough to inspect pallu sheen and zari weight before ordering.",
    ],
  },
  blog: {
    title: "The Loom Journal",
    subtitle: "Care notes, drape traditions and seasonal weave essays.",
    body: () => [
      "Caring for Zari & Tissue Silks: Always refold pure silk sarees every few months along new creases, wrapped in unbleached muslin away from plastic bags and direct perfume.",
      "Choosing Between Katan, Tissue & Organza: Satin katan flows seamlessly for evening receptions; tissue reflects warm oil-lamp light for bridal rituals; crisp organza brings airy poise to daytime ceremonies.",
    ],
  },
  privacy: {
    title: "Privacy Policy & DPDP Compliance",
    subtitle: "Your personal data rights under India's Digital Personal Data Protection Act.",
    body: (_b, _a, email) => [
      "We collect only the details necessary to fulfil your order, send consented updates and issue GST invoices. Card details are never stored on our servers.",
      "Analytics events (entrance_skipped, view_item, search, add_to_cart, begin_checkout, payment_failed, purchase) contain zero personal identifiers.",
      `To request a copy of your stored data or account deletion under the DPDP Act, write to ${email}. Confirm exact legal retention clauses with your CA or counsel prior to launch.`,
    ],
  },
  terms: {
    title: "Terms of Sale",
    subtitle: "Transparent pricing, server-side reservations and single-seller terms.",
    body: (b, _a, _e, _p, gstin) => [
      `All orders placed with ${b} (GSTIN: ${gstin}) are priced in Indian Rupees inclusive of applicable GST.`,
      "Many weaves are single-piece editions. Proceeding to checkout atomically reserves your piece for 15 minutes.",
      "If a late payment completes after stock is exhausted, the order is automatically flagged for refund and both patron and staff are notified.",
    ],
  },
  shipping: {
    title: "Shipping & Dispatch",
    subtitle: "Free insured shipping across India; tracked delivery worldwide.",
    body: () => [
      "Ready-to-ship sarees dispatch in 3–4 working days. Custom dyeing adds 3–5 working days; made-to-order weaves state their dedicated timeline on the product page.",
      "Estimated delivery after dispatch: India 5–7 business days (free insured transit). International orders 8–15 business days, priced by destination country and parcel weight.",
    ],
  },
  returns: {
    title: "Returns & Refunds",
    subtitle: "Protecting heirloom handloom quality.",
    body: (_b, _a, email, _p, _g, ret) => [
      `Returns or exchanges are accepted strictly for damaged, defective or wrong items within ${ret}.`,
      "Please record a continuous unboxing video from the sealed parcel so transit issues can be resolved quickly.",
      `Initiate a request from your Order Detail page or email ${email} with your order reference.`,
    ],
  },
  grievance: {
    title: "Grievance Officer",
    subtitle: "Published pursuant to India's Consumer Protection (E-Commerce) Rules, 2020.",
    body: (b, addr, email, phone) => [
      `Entity: ${b} (Placeholder — insert legal entity name & registration before launch)`,
      `Grievance Officer: Store Owner / Compliance Lead (replace with named officer)`,
      `Address: ${addr}`,
      `Email: ${email} · Phone: ${phone}`,
      "Acknowledgement timeline: within 48 hours · Resolution target: within 30 days.",
    ],
  },
};

export default async function ContentPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const page = PAGES[slug];
  if (!page) notFound();

  const s = getStoreSettings();
  const paragraphs = page.body(
    s.brandName,
    s.cityAndAddress,
    s.supportEmail,
    s.supportPhone,
    s.gstin,
    s.returnWindow
  );

  return (
    <article className="max-w-3xl mx-auto px-4 sm:px-6 py-14 sm:py-20 space-y-6">
      <nav className="text-xs text-charcoal-muted flex gap-2">
        <Link href="/" className="hover:text-maroon">Home</Link>
        <span>/</span>
        <span className="text-charcoal">{page.title}</span>
      </nav>
      <header className="border-b temple-border pb-6">
        <h1 className="font-serif text-4xl sm:text-5xl text-maroon">{page.title}</h1>
        <p className="text-base text-charcoal-muted mt-2">{page.subtitle}</p>
      </header>
      <div className="space-y-4 text-base text-charcoal leading-relaxed">
        {paragraphs.map((text, idx) => (
          <p key={idx}>{text}</p>
        ))}
      </div>
    </article>
  );
}
