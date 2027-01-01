import type { Metadata } from "next";
import Link from "next/link";
import Image from "next/image";
import {
  ArrowRight,
  CheckCircle2,
  Clock,
  Mail,
  MapPin,
  Phone,
  ShieldCheck,
  Truck,
  Wrench,
  CreditCard,
  AlertTriangle,
} from "lucide-react";

export const metadata: Metadata = {
  title: "About USA Used Auto Parts | Quincy, MA Recycled OEM Auto Parts",
  description:
    "Learn about USA Used Auto Parts (usausedautopart.com) at 86 E Howard St, Quincy, MA 02169. VIN-verified recycled OEM engines, transmissions, 6-month warranty, and safe card-protected checkout.",
  alternates: {
    canonical: "/about-us",
  },
};

export default function AboutUs() {
  return (
    <div className="min-h-screen bg-white">
      {/* Hero Section */}
      <section className="relative overflow-hidden bg-blue-950 text-white">
        <div className="absolute inset-0 bg-[url('/mainpagebg.jpg')] opacity-10 bg-cover bg-center"></div>

        <div className="relative container mx-auto px-4 py-16 md:py-20">
          <div className="max-w-4xl mx-auto text-center">
            <div className="inline-flex items-center bg-blue-500/20 backdrop-blur-sm rounded-full px-5 py-2 mb-6 border border-blue-400/30">
              <MapPin className="w-4 h-4 mr-2 text-blue-200" />
              <span className="text-xs sm:text-sm font-medium text-blue-100">
                86 E Howard St, Quincy, MA 02169, USA
              </span>
            </div>

            <h1 className="text-3xl sm:text-5xl md:text-6xl font-extrabold mb-5 tracking-tight">
              About USA Used Auto Parts
            </h1>

            <p className="text-base sm:text-xl text-blue-100 mb-8 max-w-3xl mx-auto leading-relaxed">
              USA Used Auto Parts (<strong className="text-white">usausedautopart.com</strong>) is a
              Massachusetts-based supplier of tested, VIN-verified recycled OEM engines,
              transmissions, and replacement auto parts shipped nationwide with written warranty
              coverage and card-protected ordering.
            </p>

            <div className="flex flex-col sm:flex-row gap-3 justify-center items-center text-sm mb-8">
              <a
                href="tel:+16173187948"
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-white/10 hover:bg-white/20 border border-white/25 transition-colors font-semibold"
              >
                <Phone className="w-4 h-4 text-emerald-300" />
                (617) 318-7948
              </a>
              <a
                href="mailto:part@usausedautopart.com"
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-white/10 hover:bg-white/20 border border-white/25 transition-colors font-semibold"
              >
                <Mail className="w-4 h-4 text-blue-200" />
                part@usausedautopart.com
              </a>
            </div>

            <div className="flex flex-col sm:flex-row gap-4 justify-center">
              <Link
                href="/buyer-protection"
                className="inline-flex items-center justify-center px-7 py-3.5 bg-emerald-600 hover:bg-emerald-700 rounded-xl text-base font-bold transition-colors shadow-sm"
              >
                <ShieldCheck className="mr-2 w-5 h-5" />
                Buyer Protection & Verification
              </Link>
              <Link
                href="/parts"
                className="inline-flex items-center justify-center px-7 py-3.5 bg-white text-blue-950 hover:bg-blue-50 rounded-xl text-base font-bold transition-colors shadow-sm"
              >
                Browse Parts Catalog
                <ArrowRight className="ml-2 w-4 h-4" />
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* 4 Concrete Operational Pillars */}
      <section className="py-14 bg-slate-50 border-b border-slate-200">
        <div className="container mx-auto px-4 max-w-6xl">
          <div className="text-center max-w-2xl mx-auto mb-10">
            <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900 mb-2">
              How Every Order Is Verified & Fulfilled
            </h2>
            <p className="text-sm text-slate-600">
              Built for repair shops, fleet managers, and vehicle owners who need accurate fitment
              and transparent terms before paying.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm">
              <div className="w-11 h-11 rounded-xl bg-blue-600 text-white flex items-center justify-center mb-4">
                <CheckCircle2 className="w-6 h-6" />
              </div>
              <h3 className="text-base font-bold text-slate-900 mb-2">
                17-Digit NHTSA VIN & Hollander Fitment Check
              </h3>
              <p className="text-xs text-slate-600 leading-relaxed">
                Every powertrain order is cross-referenced against your VIN and Hollander
                Interchange factory codes before dispatch so you get an exact fit.
              </p>
            </div>

            <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm">
              <div className="w-11 h-11 rounded-xl bg-emerald-600 text-white flex items-center justify-center mb-4">
                <Wrench className="w-6 h-6" />
              </div>
              <h3 className="text-base font-bold text-slate-900 mb-2">
                Multi-Point Mechanical Inspection
              </h3>
              <p className="text-xs text-slate-600 leading-relaxed">
                Engines undergo compression and leak-down verification. Transmissions are checked
                for fluid clarity, pan cleanliness, and torque-converter integrity.
              </p>
            </div>

            <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm">
              <div className="w-11 h-11 rounded-xl bg-slate-900 text-white flex items-center justify-center mb-4">
                <ShieldCheck className="w-6 h-6" />
              </div>
              <h3 className="text-base font-bold text-slate-900 mb-2">
                6-Month Mechanical Warranty & 30-Day Returns
              </h3>
              <p className="text-xs text-slate-600 leading-relaxed">
                Major mechanical assemblies are backed by a written 6-month core replacement
                warranty and a 30-day Return Authorization (RA) policy.
              </p>
            </div>

            <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm">
              <div className="w-11 h-11 rounded-xl bg-indigo-600 text-white flex items-center justify-center mb-4">
                <Truck className="w-6 h-6" />
              </div>
              <h3 className="text-base font-bold text-slate-900 mb-2">
                50-State Insured Freight
              </h3>
              <p className="text-xs text-slate-600 leading-relaxed">
                Strapped, shrink-wrapped palletized LTL freight delivered to commercial repair
                shops or residential addresses (liftgate available) in 3–5 business days.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Company & Facility Verification Card */}
      <section className="py-16">
        <div className="container mx-auto px-4 max-w-6xl">
          <div className="grid lg:grid-cols-2 gap-10 items-center">
            <div className="bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 shadow-sm space-y-5">
              <div>
                <span className="inline-block text-xs font-semibold px-3 py-1 rounded-full bg-blue-50 text-blue-700 border border-blue-200 mb-2">
                  Official Business Details
                </span>
                <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900">
                  Company & Facility Verification
                </h2>
                <p className="text-sm text-slate-600 mt-1">
                  Verify our official Massachusetts contact details directly before placing an
                  order.
                </p>
              </div>

              <div className="space-y-3 text-sm">
                <div className="flex items-start gap-3 p-3.5 rounded-xl bg-slate-50 border border-slate-200/80">
                  <MapPin className="w-5 h-5 text-blue-600 shrink-0 mt-0.5" />
                  <div>
                    <p className="text-xs font-semibold text-slate-500">Headquarters & Parts Desk</p>
                    <p className="font-bold text-slate-900">
                      86 E Howard St, Quincy, MA 02169, USA
                    </p>
                  </div>
                </div>

                <div className="flex items-start gap-3 p-3.5 rounded-xl bg-slate-50 border border-slate-200/80">
                  <Phone className="w-5 h-5 text-blue-600 shrink-0 mt-0.5" />
                  <div>
                    <p className="text-xs font-semibold text-slate-500">Direct Phone Line</p>
                    <a
                      href="tel:+16173187948"
                      className="font-bold text-slate-900 hover:text-blue-600"
                    >
                      +1 (617) 318-7948
                    </a>
                  </div>
                </div>

                <div className="flex items-start gap-3 p-3.5 rounded-xl bg-slate-50 border border-slate-200/80">
                  <Mail className="w-5 h-5 text-blue-600 shrink-0 mt-0.5" />
                  <div>
                    <p className="text-xs font-semibold text-slate-500">Official Email</p>
                    <a
                      href="mailto:part@usausedautopart.com"
                      className="font-bold text-slate-900 hover:text-blue-600 break-all"
                    >
                      part@usausedautopart.com
                    </a>
                  </div>
                </div>

                <div className="flex items-start gap-3 p-3.5 rounded-xl bg-slate-50 border border-slate-200/80">
                  <Clock className="w-5 h-5 text-blue-600 shrink-0 mt-0.5" />
                  <div>
                    <p className="text-xs font-semibold text-slate-500">Support Hours (ET)</p>
                    <p className="font-bold text-slate-900">
                      Mon–Fri: 9:00 AM – 5:00 PM ET &bull; Sat: 10:00 AM – 2:00 PM ET
                    </p>
                    <p className="text-xs text-slate-500">Sunday: Closed (online quotes 24/7)</p>
                  </div>
                </div>
              </div>
            </div>

            <div className="rounded-2xl overflow-hidden shadow-lg border border-slate-200">
              <Image
                src="/aboutusmain.jpg"
                alt="USA Used Auto Parts — Recycled OEM Engines and Transmissions"
                width={640}
                height={520}
                className="object-cover w-full h-full"
              />
            </div>
          </div>
        </div>
      </section>

      {/* Safe Payment & Domain Disambiguation Banner */}
      <section className="py-12 bg-slate-50 border-t border-slate-200">
        <div className="container mx-auto px-4 max-w-6xl space-y-6">
          <div className="grid md:grid-cols-2 gap-6">
            <div className="bg-emerald-50 border border-emerald-200 rounded-2xl p-6">
              <div className="flex items-center gap-2.5 mb-2">
                <CreditCard className="w-5 h-5 text-emerald-700" />
                <h3 className="text-lg font-bold text-emerald-950">Safe Payment Policy</h3>
              </div>
              <p className="text-sm text-emerald-900 leading-relaxed">
                We accept <strong>major credit and debit cards only</strong> (Visa, Mastercard,
                American Express, Discover) with itemized written invoices and full cardholder
                dispute protection. We <strong>never</strong> ask customers to pay via Zelle,
                CashApp, Venmo, wire transfer, cryptocurrency, or gift cards.
              </p>
            </div>

            <div className="bg-amber-50 border border-amber-200 rounded-2xl p-6">
              <div className="flex items-center gap-2.5 mb-2">
                <AlertTriangle className="w-5 h-5 text-amber-700" />
                <h3 className="text-lg font-bold text-amber-950">Official Domain Notice</h3>
              </div>
              <p className="text-sm text-amber-900 leading-relaxed">
                <strong>https://usausedautopart.com</strong> (Quincy, MA 02169) is an independent
                business and is <strong>not affiliated</strong> with{" "}
                <em>USA Parts Online Corporation</em>, <em>usedoemautopart.com</em>,{" "}
                <em>usaautopart.online</em>, or other similarly named broker websites. Always verify
                the exact URL and <code>@usausedautopart.com</code> email before ordering.
              </p>
            </div>
          </div>

          <div className="bg-blue-900 text-white rounded-2xl p-8 text-center">
            <h2 className="text-2xl sm:text-3xl font-extrabold mb-3">
              Have Questions Before You Order?
            </h2>
            <p className="text-blue-100 text-sm sm:text-base max-w-2xl mx-auto mb-6">
              Read our complete buyer protection guide, review our written warranty terms, or speak
              directly with our Quincy, MA parts specialists.
            </p>
            <div className="flex flex-wrap justify-center gap-3">
              <Link
                href="/buyer-protection"
                className="px-6 py-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 font-bold text-sm transition-colors"
              >
                Buyer Protection Guide
              </Link>
              <Link
                href="/refunds"
                className="px-6 py-3 rounded-xl bg-white text-blue-900 hover:bg-blue-50 font-bold text-sm transition-colors"
              >
                Warranty & Returns Policy
              </Link>
              <Link
                href="/contact"
                className="px-6 py-3 rounded-xl border border-white/40 hover:bg-white/10 font-bold text-sm transition-colors"
              >
                Contact Our Team
              </Link>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
