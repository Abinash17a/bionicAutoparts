"use client";

import * as React from "react";
import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Menu, X, Phone } from "lucide-react";

const NAV_ITEMS = [
  { title: "Home", path: "/" },
  { title: "Used Engines", path: "/used-engines" },
  { title: "Transmissions", path: "/used-transmissions" },
  { title: "All Parts", path: "/parts" },
  { title: "About", path: "/about-us" },
  { title: "Contact", path: "/contact" },
  { title: "Blogs", path: "/blogs" },
];

export default function Header() {
  const pathname = usePathname();
  const [mobileOpen, setMobileOpen] = React.useState(false);
  const isHome = pathname === "/";

  React.useEffect(() => {
    if (!mobileOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setMobileOpen(false);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [mobileOpen]);

  const isActive = (path: string) => pathname === path;

  return (
    <>
      {/* Floating Navigation Card Sitting Directly Over Hero/Page */}
      <nav
        aria-label="Main Navigation"
        className="fixed top-3 md:top-[18px] left-0 right-0 w-full flex justify-center z-[1100] pointer-events-none px-3 sm:px-5 md:px-8"
      >
        <div className="w-[94%] sm:w-[92%] md:w-[90%] max-w-[1450px] h-[80px] md:h-[105px] pointer-events-auto flex items-center justify-between px-4 sm:px-5 md:px-7 lg:px-8 bg-white rounded-2xl md:rounded-[20px] border border-slate-200/90 shadow-[0_10px_30px_-5px_rgba(0,0,0,0.16),0_4px_12px_-2px_rgba(0,0,0,0.08)]">
          {/* Logo + Brand */}
          <Link
            href="/"
            className="flex items-center transition-all duration-200 hover:opacity-90 hover:scale-[1.02]"
          >
            <Image
              src="/logo and landing/usedautopartslogo.png"
              alt="USA Used Auto Parts"
              width={380}
              height={120}
              sizes="(max-width: 768px) 200px, 280px"
              className="h-[64px] md:h-[90px] w-auto object-contain"
              priority
            />
          </Link>

          {/* Desktop Navigation */}
          <div className="hidden md:flex items-center gap-1 lg:gap-2">
            {NAV_ITEMS.map((item) => {
              const active = isActive(item.path);
              return (
                <Link
                  key={item.title}
                  href={item.path}
                  className={`px-2.5 lg:px-3 py-2 rounded-[10px] text-[0.85rem] lg:text-[0.9rem] transition-all duration-200 ${
                    active
                      ? "text-[#2563eb] font-bold bg-[#2563eb]/10 hover:bg-[#2563eb]/15"
                      : "text-gray-800 font-medium hover:text-[#2563eb] hover:bg-[#2563eb]/5"
                  }`}
                >
                  {item.title}
                </Link>
              );
            })}
            <a
              href="tel:+16173187948"
              className="hidden lg:inline-flex items-center gap-1.5 ml-2 px-4 py-2.5 rounded-full bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold shadow-md hover:shadow-lg transition-all whitespace-nowrap"
            >
              <Phone className="w-3.5 h-3.5" />
              (617) 318-7948
            </a>
          </div>

          {/* Mobile Menu Button */}
          <button
            type="button"
            aria-label="Open navigation menu"
            aria-expanded={mobileOpen}
            onClick={() => setMobileOpen(true)}
            className="flex md:hidden items-center justify-center text-gray-800 p-2 rounded-[10px] hover:bg-[#2563eb]/5 transition-colors"
          >
            <Menu className="w-6 h-6" />
          </button>
        </div>
      </nav>

      {/* Spacer for non-home pages so fixed navbar doesn't obscure top content */}
      {!isHome && (
        <div
          className="h-[95px] md:h-[125px] w-full pointer-events-none"
          aria-hidden="true"
        />
      )}

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-[1200] md:hidden" role="dialog" aria-modal="true" aria-label="Mobile Navigation">
          <div
            className="fixed inset-0 bg-black/50 backdrop-blur-[1px]"
            onClick={() => setMobileOpen(false)}
          />
          <div className="fixed top-0 right-0 bottom-0 w-[290px] bg-white border-l border-gray-200 shadow-2xl p-5 flex flex-col">
            <div className="flex items-center justify-between mb-6">
              <Link
                href="/"
                onClick={() => setMobileOpen(false)}
                className="flex items-center"
              >
                <Image
                  src="/logo and landing/usedautopartslogo.png"
                  alt="USA Used Auto Parts"
                  width={260}
                  height={85}
                  className="h-[60px] w-auto object-contain"
                />
              </Link>
              <button
                type="button"
                onClick={() => setMobileOpen(false)}
                aria-label="Close navigation menu"
                className="p-2 text-gray-800 rounded-lg hover:bg-gray-100 transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <ul className="space-y-1.5 pt-1">
              {NAV_ITEMS.map((item) => {
                const active = isActive(item.path);
                return (
                  <li key={item.title}>
                    <Link
                      href={item.path}
                      onClick={() => setMobileOpen(false)}
                      className={`block px-4 py-2.5 rounded-[10px] text-[0.95rem] transition-colors ${
                        active
                          ? "text-[#2563eb] font-bold bg-[#2563eb]/10"
                          : "text-gray-800 font-medium hover:bg-black/5"
                      }`}
                    >
                      {item.title}
                    </Link>
                  </li>
                );
              })}
            </ul>

            <a
              href="tel:+16173187948"
              onClick={() => setMobileOpen(false)}
              className="mt-6 w-full inline-flex items-center justify-center gap-2 px-4 py-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-bold shadow-md transition-colors"
            >
              <Phone className="w-4 h-4" />
              Call (617) 318-7948
            </a>
          </div>
        </div>
      )}
    </>
  );
}
