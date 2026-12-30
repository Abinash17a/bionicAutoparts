"use client";

import React from "react";
import { usePathname, useRouter } from "next/navigation";
import { Phone, FileText } from "lucide-react";

const HIDDEN_PREFIXES = ["/portal", "/payment", "/checkout", "/confirmation", "/zen"];

export default function MobileStickyLeadBar() {
  const pathname = usePathname() || "";
  const router = useRouter();

  if (HIDDEN_PREFIXES.some((prefix) => pathname.startsWith(prefix))) {
    return null;
  }

  const handleQuoteClick = () => {
    const quoteEl =
      document.getElementById("quote-form") ||
      document.getElementById("vehicle-year");
    if (quoteEl) {
      quoteEl.scrollIntoView({ behavior: "smooth", block: "center" });
      return;
    }
    router.push("/used-engines#quote-form");
  };

  return (
    <div
      className="md:hidden fixed bottom-0 inset-x-0 z-40 bg-slate-950/95 backdrop-blur-md border-t border-slate-800 px-3 py-2.5 shadow-[0_-4px_20px_rgba(0,0,0,0.35)]"
      style={{
        paddingBottom: "max(0.625rem, env(safe-area-inset-bottom, 0px))",
      }}
    >
      <div className="max-w-lg mx-auto grid grid-cols-2 gap-2.5">
        <a
          href="tel:+16173187948"
          className="flex items-center justify-center gap-1.5 py-2.5 px-3 rounded-xl bg-emerald-600 active:bg-emerald-700 text-white font-bold text-xs shadow-md"
        >
          <Phone className="w-4 h-4 shrink-0" />
          <span>Call (617) 318-7948</span>
        </a>
        <button
          type="button"
          onClick={handleQuoteClick}
          className="flex items-center justify-center gap-1.5 py-2.5 px-3 rounded-xl bg-blue-600 active:bg-blue-700 text-white font-bold text-xs shadow-md"
        >
          <FileText className="w-4 h-4 shrink-0" />
          <span>Get Free Quote</span>
        </button>
      </div>
    </div>
  );
}
