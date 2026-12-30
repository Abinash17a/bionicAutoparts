import React from "react";
import Link from "next/link";
import { ClipboardList, ShieldCheck, Truck, Star, CheckCircle2 } from "lucide-react";

interface HowItWorksTrustProps {
  partLabel?: string;
}

const BUYER_REVIEWS = [
  {
    name: "Marcus R.",
    role: "Independent Repair Shop • Dallas, TX",
    vehicle: "2018 Ford F-150 3.5L EcoBoost Engine",
    quote:
      "They verified the VIN 8th digit and Hollander interchange before shipping. Engine arrived strapped on a clean pallet in 4 business days and fired right up with zero codes.",
  },
  {
    name: "David K.",
    role: "Fleet Maintenance • Columbus, OH",
    vehicle: "2019 Chevy Silverado 5.3L & 6L80",
    quote:
      "Saved our shop over $3,200 compared to dealer reman. Clear mileage documentation, fast freight tracking, and real parts specialists on the phone.",
  },
  {
    name: "Elena G.",
    role: "Vehicle Owner • Tampa, FL",
    vehicle: "2017 Nissan Altima 2.5L CVT Transmission",
    quote:
      "Shipped directly to my local mechanic so I didn't have to deal with liftgate delivery. Smooth shifts and backed by their 6-month warranty.",
  },
];

export default function HowItWorksTrust({ partLabel = "OEM Auto Parts" }: HowItWorksTrustProps) {
  return (
    <section className="space-y-8">
      {/* 3-Step Ordering Process */}
      <div className="bg-white rounded-2xl p-6 md:p-8 shadow-sm border border-slate-200">
        <div className="text-center max-w-2xl mx-auto mb-6">
          <span className="inline-block px-3 py-1 rounded-full text-xs font-semibold bg-blue-50 text-blue-700 border border-blue-200 mb-2">
            Simple, VIN-Verified Ordering
          </span>
          <h2 className="text-2xl font-bold text-slate-900">
            How to Order {partLabel} in 3 Easy Steps
          </h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          <div className="p-5 rounded-xl bg-slate-50 border border-slate-200/80">
            <div className="w-10 h-10 rounded-lg bg-blue-600 text-white flex items-center justify-center mb-3 font-bold">
              <ClipboardList className="w-5 h-5" />
            </div>
            <h3 className="text-base font-bold text-slate-900 mb-1.5">
              1. Submit Your Vehicle or VIN
            </h3>
            <p className="text-xs text-slate-600 leading-relaxed">
              Enter your Year, Make, Model, and Part (or 17-digit VIN). Our parts desk checks live stock across our nationwide dismantling network within minutes.
            </p>
          </div>

          <div className="p-5 rounded-xl bg-slate-50 border border-slate-200/80">
            <div className="w-10 h-10 rounded-lg bg-emerald-600 text-white flex items-center justify-center mb-3 font-bold">
              <ShieldCheck className="w-5 h-5" />
            </div>
            <h3 className="text-base font-bold text-slate-900 mb-1.5">
              2. Fitment & Inspection Verification
            </h3>
            <p className="text-xs text-slate-600 leading-relaxed">
              We confirm exact Hollander Interchange compatibility, mileage, and compression/bench test results before you pay—no guesswork or wrong-fit headaches.
            </p>
          </div>

          <div className="p-5 rounded-xl bg-slate-50 border border-slate-200/80">
            <div className="w-10 h-10 rounded-lg bg-slate-900 text-white flex items-center justify-center mb-3 font-bold">
              <Truck className="w-5 h-5" />
            </div>
            <h3 className="text-base font-bold text-slate-900 mb-1.5">
              3. Fast Insured US Freight
            </h3>
            <p className="text-xs text-slate-600 leading-relaxed">
              Shipped on a sealed pallet directly to your repair shop or residential address in 3–5 business days, backed by our 6-month replacement warranty.
            </p>
          </div>
        </div>
      </div>

      {/* Buyer & Repair Shop Proof */}
      <div className="bg-white rounded-2xl p-6 md:p-8 shadow-sm border border-slate-200">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 mb-6">
          <div>
            <h2 className="text-xl font-bold text-slate-900">
              Trusted by Repair Shops & Drivers Nationwide
            </h2>
            <p className="text-xs text-slate-500">
              Every engine and transmission ships with written warranty coverage and live freight tracking.
            </p>
          </div>
          <Link
            href="/refunds"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-blue-600 hover:underline"
          >
            <CheckCircle2 className="w-4 h-4 text-emerald-600" />
            6-Month Warranty & 30-Day Return Policy
          </Link>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          {BUYER_REVIEWS.map((rev) => (
            <div
              key={rev.name}
              className="p-5 rounded-xl bg-slate-50 border border-slate-200/80 flex flex-col justify-between"
            >
              <div>
                <div className="flex items-center gap-0.5 text-amber-500 mb-2">
                  {[0, 1, 2, 3, 4].map((i) => (
                    <Star key={i} className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
                  ))}
                </div>
                <p className="text-xs text-slate-700 leading-relaxed mb-3">
                  &ldquo;{rev.quote}&rdquo;
                </p>
              </div>
              <div className="pt-3 border-t border-slate-200/80">
                <p className="text-xs font-bold text-slate-900">{rev.name}</p>
                <p className="text-[11px] text-slate-500">{rev.role}</p>
                <p className="text-[11px] font-medium text-blue-700 mt-0.5">{rev.vehicle}</p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
