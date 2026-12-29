"use client";

import React, { useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  ChevronDown,
  Heart,
  Home,
  Menu,
  Search,
  ShoppingBag,
  Sparkles,
  User,
  X,
} from "lucide-react";
import { MENU_STRUCTURE } from "@/lib/config";
import type { StoreSettings } from "@/lib/types";
import { useStore } from "./StoreProvider";

export function Header({ settings }: { settings: StoreSettings }) {
  const { quote, wishlistIds, user } = useStore();
  const pathname = usePathname();
  const router = useRouter();
  const [menuOpen, setMenuOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [activeDrop, setActiveDrop] = useState<string | null>(null);

  const bagCount = quote?.totalSareeQty ?? 0;
  const isHome = pathname === "/";

  const submitSearch = (e: React.FormEvent) => {
    e.preventDefault();
    const q = searchQuery.trim();
    setSearchOpen(false);
    setMenuOpen(false);
    if (q) {
      router.push(`/search?q=${encodeURIComponent(q)}`);
    } else {
      router.push("/collections/all");
    }
  };

  return (
    <>
      {/* Announcement Bar */}
      <div className="bg-maroon text-ivory text-xs sm:text-sm py-2 px-4 text-center tracking-wide border-b border-gold/40">
        <span className="font-medium">{settings.announcementText}</span>
      </div>

      {/* Main Sticky Header */}
      <header className="sticky top-0 z-40 bg-ivory/95 backdrop-blur-md border-b temple-border">
        <div className="max-w-7xl mx-auto px-4 sm:px-6">
          <div className="flex items-center justify-between h-16 md:h-20 gap-3">
            {/* Mobile Menu Button */}
            <button
              type="button"
              onClick={() => setMenuOpen(true)}
              aria-label="Open menu"
              className="md:hidden tap-target flex items-center justify-center text-charcoal hover:text-maroon"
            >
              <Menu className="w-6 h-6" />
            </button>

            {/* Brand Wordmark */}
            <Link
              href={isHome ? "#storefront" : "/"}
              className="flex flex-col items-start md:items-center leading-none shrink-0 group"
            >
              <span className="font-serif text-2xl sm:text-3xl tracking-[0.22em] font-semibold text-maroon group-hover:text-maroon-deep transition-colors">
                {settings.brandName}
              </span>
              <span className="text-[10px] tracking-[0.26em] uppercase text-charcoal-muted mt-0.5 hidden sm:block">
                Elegance
              </span>
            </Link>

            {/* Desktop Mega Menu */}
            <nav
              aria-label="Primary categories"
              className="hidden lg:flex items-center gap-4 xl:gap-5 text-sm font-medium text-charcoal"
            >
              {MENU_STRUCTURE.map((item) => {
                const hasChildren = "children" in item && item.children.length > 0;
                return (
                  <div
                    key={item.label}
                    className="relative"
                    onMouseEnter={() => hasChildren && setActiveDrop(item.label)}
                    onMouseLeave={() => hasChildren && setActiveDrop(null)}
                  >
                    <Link
                      href={item.href}
                      className="inline-flex items-center gap-1 py-2 whitespace-nowrap hover:text-maroon transition-colors"
                    >
                      <span>{item.label}</span>
                      {hasChildren && <ChevronDown className="w-3.5 h-3.5 opacity-70" />}
                    </Link>

                    {hasChildren && activeDrop === item.label && (
                      <div className="absolute left-0 top-full pt-1 w-52 z-50">
                        <div className="bg-ivory border temple-border rounded-md shadow-xl py-2">
                          {"children" in item &&
                            item.children.map((child) => (
                              <Link
                                key={child.href}
                                href={child.href}
                                onClick={() => setActiveDrop(null)}
                                className="block px-4 py-2.5 text-sm text-charcoal hover:bg-ivory-soft hover:text-maroon transition-colors"
                              >
                                {child.label}
                              </Link>
                            ))}
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}
            </nav>

            {/* Right Utility Icons */}
            <div className="flex items-center gap-1 sm:gap-2">
              <button
                type="button"
                onClick={() => setSearchOpen(true)}
                aria-label="Search sarees"
                className="tap-target flex items-center justify-center rounded-full hover:bg-ivory-soft text-charcoal hover:text-maroon transition-colors"
              >
                <Search className="w-5 h-5" />
              </button>

              <Link
                href="/account"
                aria-label="Account"
                className="tap-target hidden sm:flex items-center justify-center rounded-full hover:bg-ivory-soft text-charcoal hover:text-maroon transition-colors"
                title={user ? `Signed in as ${user.name}` : "Sign in"}
              >
                <User className="w-5 h-5" />
              </Link>

              <Link
                href="/wishlist"
                aria-label={`Wishlist (${wishlistIds.length} saved)`}
                className="tap-target relative flex items-center justify-center rounded-full hover:bg-ivory-soft text-charcoal hover:text-maroon transition-colors"
              >
                <Heart className="w-5 h-5" />
                {wishlistIds.length > 0 && (
                  <span className="absolute top-1.5 right-1 min-w-4 h-4 px-1 rounded-full bg-gold text-ivory text-[10px] font-semibold flex items-center justify-center">
                    {wishlistIds.length}
                  </span>
                )}
              </Link>

              <Link
                href="/cart"
                aria-label={`Shopping bag (${bagCount} items)`}
                className="tap-target relative flex items-center justify-center rounded-full hover:bg-ivory-soft text-charcoal hover:text-maroon transition-colors"
              >
                <ShoppingBag className="w-5 h-5" />
                {bagCount > 0 && (
                  <span className="absolute top-1.5 right-1 min-w-4 h-4 px-1 rounded-full bg-maroon text-ivory text-[10px] font-semibold flex items-center justify-center">
                    {bagCount}
                  </span>
                )}
              </Link>
            </div>
          </div>
        </div>
      </header>

      {/* Search Overlay */}
      {searchOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Search catalogue"
          className="fixed inset-0 z-50 bg-charcoal/55 backdrop-blur-xs flex items-start justify-center pt-20 px-4"
          onClick={() => setSearchOpen(false)}
        >
          <div
            className="w-full max-w-2xl bg-ivory border temple-border rounded-lg shadow-2xl p-6"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between mb-4">
              <h2 className="font-serif text-2xl text-maroon">Search our looms</h2>
              <button
                type="button"
                onClick={() => setSearchOpen(false)}
                aria-label="Close search"
                className="tap-target flex items-center justify-center text-charcoal-muted hover:text-maroon"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={submitSearch} className="flex gap-2">
              <input
                autoFocus
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search tissue, satin katan, maroon, bridal, gota patti…"
                className="flex-1 min-h-[44px] rounded-md border border-gold/60 bg-white px-4 text-base text-charcoal focus:outline-none focus:ring-2 focus:ring-maroon"
              />
              <button
                type="submit"
                className="min-h-[44px] px-5 rounded-md bg-maroon text-ivory font-medium hover:bg-maroon-deep transition-colors"
              >
                Search
              </button>
            </form>
            <div className="mt-4 flex flex-wrap gap-2 text-xs">
              {["Tissue", "Satin Katan", "Bridal", "Under ₹5,000", "Midnight Navy", "Gota Patti"].map((tag) => (
                <button
                  key={tag}
                  type="button"
                  onClick={() => {
                    setSearchOpen(false);
                    if (tag === "Under ₹5,000") router.push("/collections/under-5000");
                    else if (tag === "Bridal") router.push("/collections/bridal");
                    else router.push(`/search?q=${encodeURIComponent(tag)}`);
                  }}
                  className="px-3 py-1.5 rounded-full border temple-border text-charcoal-muted hover:border-maroon hover:text-maroon transition-colors"
                >
                  {tag}
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Mobile Navigation Drawer */}
      {menuOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Mobile menu"
          className="fixed inset-0 z-50 md:hidden flex"
        >
          <div className="fixed inset-0 bg-charcoal/55" onClick={() => setMenuOpen(false)} />
          <aside className="relative w-80 max-w-[85vw] bg-ivory h-full shadow-2xl flex flex-col border-r temple-border">
            <div className="flex items-center justify-between px-5 py-4 border-b temple-border">
              <span className="font-serif text-2xl tracking-[0.2em] text-maroon font-semibold">
                {settings.brandName}
              </span>
              <button
                type="button"
                onClick={() => setMenuOpen(false)}
                aria-label="Close menu"
                className="tap-target flex items-center justify-center"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto px-5 py-4 space-y-4">
              {MENU_STRUCTURE.map((item) => (
                <div key={item.label} className="border-b border-gold/20 pb-3">
                  <Link
                    href={item.href}
                    onClick={() => setMenuOpen(false)}
                    className="block py-1.5 font-serif text-xl text-charcoal hover:text-maroon"
                  >
                    {item.label}
                  </Link>
                  {"children" in item && (
                    <div className="pl-3 mt-1 space-y-1">
                      {item.children.map((child) => (
                        <Link
                          key={child.href}
                          href={child.href}
                          onClick={() => setMenuOpen(false)}
                          className="block py-1.5 text-sm text-charcoal-muted hover:text-maroon"
                        >
                          {child.label}
                        </Link>
                      ))}
                    </div>
                  )}
                </div>
              ))}
              <div className="pt-2 space-y-2 text-sm">
                <Link href="/orders" onClick={() => setMenuOpen(false)} className="block py-2 text-charcoal">
                  Track Order
                </Link>
                <Link href="/stores" onClick={() => setMenuOpen(false)} className="block py-2 text-charcoal">
                  Flagship House
                </Link>
                <Link href="/admin" onClick={() => setMenuOpen(false)} className="block py-2 text-maroon font-medium">
                  Owner / Staff Admin
                </Link>
              </div>
            </div>
          </aside>
        </div>
      )}

      {/* Mobile Bottom Navigation */}
      <nav
        aria-label="Mobile quick navigation"
        className="md:hidden fixed bottom-0 left-0 right-0 z-40 bg-ivory/95 backdrop-blur-md border-t temple-border grid grid-cols-5 h-16"
      >
        <Link href="/" className="flex flex-col items-center justify-center text-[11px] gap-0.5 text-charcoal hover:text-maroon">
          <Home className="w-5 h-5" />
          <span>Home</span>
        </Link>
        <Link href="/collections/all" className="flex flex-col items-center justify-center text-[11px] gap-0.5 text-charcoal hover:text-maroon">
          <Sparkles className="w-5 h-5" />
          <span>Shop</span>
        </Link>
        <button
          type="button"
          onClick={() => setSearchOpen(true)}
          className="flex flex-col items-center justify-center text-[11px] gap-0.5 text-charcoal hover:text-maroon"
        >
          <Search className="w-5 h-5" />
          <span>Search</span>
        </button>
        <Link href="/cart" className="relative flex flex-col items-center justify-center text-[11px] gap-0.5 text-charcoal hover:text-maroon">
          <ShoppingBag className="w-5 h-5" />
          {bagCount > 0 && (
            <span className="absolute top-1.5 right-4 min-w-4 h-4 px-1 rounded-full bg-maroon text-ivory text-[10px] font-semibold flex items-center justify-center">
              {bagCount}
            </span>
          )}
          <span>Bag</span>
        </Link>
        <Link href="/account" className="flex flex-col items-center justify-center text-[11px] gap-0.5 text-charcoal hover:text-maroon">
          <User className="w-5 h-5" />
          <span>Account</span>
        </Link>
      </nav>
    </>
  );
}
