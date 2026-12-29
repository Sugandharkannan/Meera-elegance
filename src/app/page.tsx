import React from "react";
import { getStoreSettings, listProducts } from "@/lib/db";
import { EntranceExperience } from "@/components/EntranceExperience";
import { StorefrontHome } from "@/components/StorefrontHome";

export const dynamic = "force-dynamic";

export default async function HomePage({
  searchParams,
}: {
  searchParams: Promise<{ darshan?: string }>;
}) {
  const sp = await searchParams;
  const settings = getStoreSettings();
  const showcase = listProducts({ entranceOnly: true, limit: 3 }).items;
  const featured = listProducts({ limit: 8 }).items.filter((p) => p.isFeatured);
  const newArrivals = listProducts({ sort: "newest", limit: 8 }).items;
  const bestSellers = listProducts({ sort: "best_selling", limit: 4 }).items;

  return (
    <>
      <EntranceExperience
        settings={settings}
        showcaseProducts={showcase.length ? showcase : featured.slice(0, 3)}
        forceReplay={sp.darshan === "1"}
      />
      <StorefrontHome
        settings={settings}
        featured={featured}
        newArrivals={newArrivals}
        bestSellers={bestSellers}
      />
    </>
  );
}
