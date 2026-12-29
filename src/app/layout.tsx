import type { Metadata } from "next";
import { Cormorant_Garamond, Inter } from "next/font/google";
import "./globals.css";
import { StoreProvider } from "@/components/StoreProvider";
import { Header } from "@/components/Header";
import { Footer } from "@/components/Footer";
import { getStoreSettings } from "@/lib/db";

const cormorant = Cormorant_Garamond({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-cormorant",
  display: "swap",
});

const inter = Inter({
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  variable: "--font-inter",
  display: "swap",
});

export async function generateMetadata(): Promise<Metadata> {
  const settings = getStoreSettings();
  return {
    title: {
      default: `${settings.brandName} — ${settings.tagline}`,
      template: `%s | ${settings.brandName}`,
    },
    description:
      "Heirloom silk, tissue, satin katan, organza, mashru and bridal sarees curated directly from our flagship house for India and worldwide delivery.",
    metadataBase: new URL(settings.domain || "http://localhost:3000"),
    openGraph: {
      type: "website",
      siteName: settings.brandName,
      title: `${settings.brandName} — ${settings.tagline}`,
      description: "Temple-inspired heritage saree house shipping across India and worldwide.",
      images: ["/media/saree-maroon.jpg"],
    },
  };
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const settings = getStoreSettings();

  return (
    <html lang="en" className={`${cormorant.variable} ${inter.variable}`}>
      <body className="min-h-screen flex flex-col bg-ivory text-charcoal">
        <StoreProvider initialSettings={settings}>
          <Header settings={settings} />
          <main className="flex-1 pb-20 md:pb-0">{children}</main>
          <Footer settings={settings} />
        </StoreProvider>
      </body>
    </html>
  );
}
