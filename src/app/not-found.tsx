import React from "react";
import Link from "next/link";
import { en } from "@/lib/i18n/en";

export default function NotFound() {
  return (
    <div className="max-w-2xl mx-auto px-4 py-28 text-center">
      <p className="text-xs uppercase tracking-[0.28em] text-gold font-medium mb-2">404</p>
      <h1 className="font-serif text-5xl text-maroon">{en.states.notFoundTitle}</h1>
      <p className="text-base text-charcoal-muted mt-3">{en.states.notFoundBody}</p>
      <div className="mt-8 flex justify-center gap-3">
        <Link href="/" className="min-h-[46px] inline-flex items-center px-6 rounded-md bg-maroon text-ivory text-sm font-medium">
          Return home
        </Link>
        <Link href="/collections/all" className="min-h-[46px] inline-flex items-center px-6 rounded-md border border-gold/60 text-maroon text-sm font-medium">
          Browse sarees
        </Link>
      </div>
    </div>
  );
}
