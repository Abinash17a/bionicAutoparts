import type { Metadata } from "next";
import Link from "next/link";
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  CreditCard,
  FileCheck2,
  Mail,
  MapPin,
  Phone,
  ShieldCheck,
} from "lucide-react";

export const metadata: Metadata = {
  title: "Buyer Protection, Verification & Warranty | Is usausedautopart.com Legit?",
  description:
    "Verify USA Used Auto Parts (usausedautopart.com) at 86 E Howard St, Quincy, MA 02169 (+1-617-318-7948). Credit-card buyer protection, 6-month warranty, 30-day RA returns, and official domain verification.",
  alternates: {
    canonical: "/buyer-protection",
  },
};

const FAQ_ITEMS = [
  {
    question: "Where is USA Used Auto Parts (usausedautopart.com) located and how can I verify the business?",
    answer:
      "USA Used Auto Parts operates from 86 E Howard St, Quincy, MA 02169, USA. You can reach our parts desk directly by phone at +1 (617) 318-7948 (Monday–Friday 9:00 AM – 5:00 PM ET, Saturday 10:00 AM – 2:00 PM ET) or by email at part@usausedautopart.com.",
  },
  {
    question:
      "Is usausedautopart.com affiliated with USA Parts Online Corporation, usedoemautopart.com, or usaautopart.online?",
    answer:
      "No. usausedautopart.com is an independent auto parts supplier operating from Quincy, Massachusetts (02169) and has zero affiliation with USA Parts Online Corporation, usedoemautopart.com, usaautopart.online, or other similarly named lookalike domains. Always confirm the exact URL https://usausedautopart.com and official @usausedautopart.com email address.",
  },
  {
    question:
      "What payment methods does usausedautopart.com accept, and do you ever ask for Zelle, CashApp, or wire transfers?",
    answer:
      "We only accept major credit and debit cards (Visa, Mastercard, American Express, and Discover) accompanied by an itemized written invoice so every customer is covered by bank and cardholder dispute protection. We never ask for Zelle, CashApp, Venmo, Western Union, wire transfers, cryptocurrency, or gift cards.",
  },
  {
    question: "How do you verify engine and transmission quality and vehicle fitment before shipping?",
    answer:
      "Every engine and transmission order is cross-checked using your 17-digit VIN (via NHTSA vPIC) and Hollander Interchange numbers, inspected for compression or fluid integrity, and documented prior to strapped, shrink-wrapped LTL freight dispatch.",
  },
  {
    question: "What warranty and return policy protects my order?",
    answer:
      "Major mechanical assemblies include a written 6-month core replacement warranty and a 30-day Return Authorization (RA) return window detailed at https://usausedautopart.com/refunds.",
  },
];

export default function BuyerProtectionPage() {
  const faqSchema = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: FAQ_ITEMS.map((item) => ({
      "@type": "Question",
      name: item.question,
      acceptedAnswer: {
        "@type": "Answer",
        text: item.answer,
      },
    })),
  };

  return (
    <div className="min-h-screen bg-slate-50">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(faqSchema) }}
      />

      {/* Hero Section */}
      <section className="bg-blue-950 text-white py-14 md:py-16">
        <div className="container mx-auto px-4 max-w-5xl text-center">
          <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-emerald-500/20 border border-emerald-400/30 text-emerald-200 text-xs font-semibold mb-4">
            <ShieldCheck className="w-4 h-4" />
            Official Verification & Anti-Fraud Notice
          </div>
          <h1 className="text-3xl sm:text-5xl font-extrabold tracking-tight mb-4">
            Buyer Protection, Official Verification & Safe Ordering Guarantee
          </h1>
          <p className="text-blue-100 text-base sm:text-lg max-w-3xl mx-auto leading-relaxed">
            Confirm our verified Quincy, Massachusetts headquarters, payment safety rules, written
            warranty terms, and official domain before placing any order with USA Used Auto Parts.
          </p>
        </div>
      </section>

      <div className="container mx-auto px-4 max-w-5xl py-12 space-y-10">
        {/* Official Verification Table */}
        <section className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
          <div className="px-6 py-5 border-b border-slate-200 bg-slate-50">
            <h2 className="text-xl font-extrabold text-slate-900">
              Official Business Verification Details
            </h2>
            <p className="text-xs text-slate-600 mt-1">
              Always match every detail below before submitting payment or sharing vehicle info.
            </p>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left">
              <tbody className="divide-y divide-slate-200">
                <tr>
                  <th className="py-3.5 px-6 font-semibold text-slate-600 bg-slate-50/60 w-56">
                    Official Website
                  </th>
                  <td className="py-3.5 px-6 font-bold text-slate-900">
                    https://usausedautopart.com{" "}
                    <span className="text-xs font-normal text-slate-500">(exact non-www domain)</span>
                  </td>
                </tr>
                <tr>
                  <th className="py-3.5 px-6 font-semibold text-slate-600 bg-slate-50/60">
                    Physical Address
                  </th>
                  <td className="py-3.5 px-6 font-bold text-slate-900">
                    <span className="inline-flex items-center gap-1.5">
                      <MapPin className="w-4 h-4 text-blue-600 shrink-0" />
                      86 E Howard St, Quincy, MA 02169, USA
                    </span>
                  </td>
                </tr>
                <tr>
                  <th className="py-3.5 px-6 font-semibold text-slate-600 bg-slate-50/60">
                    Direct Parts Line
                  </th>
                  <td className="py-3.5 px-6 font-bold text-slate-900">
                    <a
                      href="tel:+16173187948"
                      className="inline-flex items-center gap-1.5 text-blue-700 hover:underline"
                    >
                      <Phone className="w-4 h-4 shrink-0" />
                      +1 (617) 318-7948
                    </a>{" "}
                    <span className="text-xs font-normal text-slate-500">
                      (Mon–Fri 9AM–5PM ET, Sat 10AM–2PM ET)
                    </span>
                  </td>
                </tr>
                <tr>
                  <th className="py-3.5 px-6 font-semibold text-slate-600 bg-slate-50/60">
                    Official Email
                  </th>
                  <td className="py-3.5 px-6 font-bold text-slate-900">
                    <a
                      href="mailto:part@usausedautopart.com"
                      className="inline-flex items-center gap-1.5 text-blue-700 hover:underline break-all"
                    >
                      <Mail className="w-4 h-4 shrink-0" />
                      part@usausedautopart.com
                    </a>
                  </td>
                </tr>
                <tr>
                  <th className="py-3.5 px-6 font-semibold text-slate-600 bg-slate-50/60">
                    Return & Warranty Policy
                  </th>
                  <td className="py-3.5 px-6">
                    <Link
                      href="/refunds"
                      className="inline-flex items-center gap-1.5 font-bold text-blue-700 hover:underline"
                    >
                      <FileCheck2 className="w-4 h-4 shrink-0" />
                      6-Month Core Warranty & 30-Day RA Return Policy (/refunds)
                    </Link>
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </section>

        {/* 4-Point Anti-Fraud & Safe Payment Guarantee */}
        <section>
          <h2 className="text-2xl font-extrabold text-slate-900 mb-5 text-center">
            4-Point Anti-Fraud & Safe Payment Guarantee
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            <div className="bg-white rounded-2xl p-6 border border-emerald-200 shadow-sm">
              <div className="flex items-center gap-2.5 mb-2">
                <CreditCard className="w-5 h-5 text-emerald-600" />
                <h3 className="text-base font-bold text-slate-900">
                  1. Credit/Debit Card Protection Only
                </h3>
              </div>
              <p className="text-sm text-slate-600 leading-relaxed">
                Every order is paid via Visa, Mastercard, American Express, or Discover so you retain
                full bank chargeback protection. We <strong>never</strong> accept or ask for Zelle,
                CashApp, Venmo, wire transfers, cryptocurrency, or gift cards.
              </p>
            </div>

            <div className="bg-white rounded-2xl p-6 border border-blue-200 shadow-sm">
              <div className="flex items-center gap-2.5 mb-2">
                <CheckCircle2 className="w-5 h-5 text-blue-600" />
                <h3 className="text-base font-bold text-slate-900">
                  2. Written Invoice & VIN/Hollander Confirmation
                </h3>
              </div>
              <p className="text-sm text-slate-600 leading-relaxed">
                Before any part leaves the dock, we confirm 17-digit VIN compatibility, Hollander
                Interchange number, mileage grade, and exact part specifications in writing.
              </p>
            </div>

            <div className="bg-white rounded-2xl p-6 border border-slate-200 shadow-sm">
              <div className="flex items-center gap-2.5 mb-2">
                <FileCheck2 className="w-5 h-5 text-slate-800" />
                <h3 className="text-base font-bold text-slate-900">
                  3. No Hidden Post-Payment Fees
                </h3>
              </div>
              <p className="text-sm text-slate-600 leading-relaxed">
                Your written quote includes clear item pricing, freight terms, and delivery scope.
                We do not charge surprise post-payment &ldquo;re-crating,&rdquo; dock, or broker
                fees.
              </p>
            </div>

            <div className="bg-white rounded-2xl p-6 border border-indigo-200 shadow-sm">
              <div className="flex items-center gap-2.5 mb-2">
                <ShieldCheck className="w-5 h-5 text-indigo-600" />
                <h3 className="text-base font-bold text-slate-900">
                  4. 6-Month Core Warranty & 30-Day RA Returns
                </h3>
              </div>
              <p className="text-sm text-slate-600 leading-relaxed">
                Eligible recycled OEM engines, transmissions, and mechanical assemblies include a
                written 6-month replacement warranty and a 30-day Return Authorization (RA) window.
              </p>
            </div>
          </div>
        </section>

        {/* Lookalike Domain Disambiguation Box */}
        <section className="bg-amber-50 border-2 border-amber-300 rounded-2xl p-6 sm:p-8">
          <div className="flex items-start gap-3">
            <AlertTriangle className="w-6 h-6 text-amber-700 shrink-0 mt-0.5" />
            <div className="space-y-2">
              <h2 className="text-lg font-extrabold text-amber-950">
                Important: Lookalike Domain Disambiguation
              </h2>
              <p className="text-sm text-amber-900 leading-relaxed">
                Because many auto parts websites use similar wording in their names, search engines
                occasionally group unrelated domains together.{" "}
                <strong>USA Used Auto Parts (https://usausedautopart.com)</strong> at{" "}
                <strong>86 E Howard St, Quincy, MA 02169</strong> is completely independent and is{" "}
                <strong>not affiliated</strong> with:
              </p>
              <ul className="list-disc list-inside text-sm text-amber-900 space-y-1 pl-1">
                <li>USA Parts Online Corporation</li>
                <li>usedoemautopart.com</li>
                <li>usaautopart.online</li>
                <li>Any other third-party site not using the exact domain <strong>usausedautopart.com</strong></li>
              </ul>
              <p className="text-xs text-amber-800 pt-1">
                If someone emails you from a free Gmail/Yahoo address or a different domain claiming
                to represent us, do not pay—call us directly at{" "}
                <a href="tel:+16173187948" className="font-bold underline">
                  +1 (617) 318-7948
                </a>
                .
              </p>
            </div>
          </div>
        </section>

        {/* Visible FAQ Matching FAQPage JSON-LD */}
        <section className="space-y-4">
          <h2 className="text-2xl font-extrabold text-slate-900">
            Frequently Asked Verification Questions
          </h2>
          <div className="space-y-3">
            {FAQ_ITEMS.map((item) => (
              <div
                key={item.question}
                className="bg-white rounded-xl p-5 border border-slate-200 shadow-sm"
              >
                <h3 className="text-base font-bold text-slate-900 mb-2">{item.question}</h3>
                <p className="text-sm text-slate-600 leading-relaxed">{item.answer}</p>
              </div>
            ))}
          </div>
        </section>

        {/* Footer CTAs */}
        <section className="bg-white rounded-2xl p-6 sm:p-8 border border-slate-200 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h2 className="text-lg font-extrabold text-slate-900">
              Ready to Request a VIN-Verified Quote?
            </h2>
            <p className="text-sm text-slate-600">
              Browse active OEM inventory or contact our Quincy, MA team directly.
            </p>
          </div>
          <div className="flex flex-wrap gap-3">
            <Link
              href="/parts"
              className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-sm font-bold transition-colors"
            >
              Browse Parts
              <ArrowRight className="w-4 h-4" />
            </Link>
            <Link
              href="/refunds"
              className="px-5 py-2.5 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-slate-800 text-sm font-bold transition-colors"
            >
              Warranty Policy
            </Link>
            <Link
              href="/contact"
              className="px-5 py-2.5 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-slate-800 text-sm font-bold transition-colors"
            >
              Contact Us
            </Link>
          </div>
        </section>
      </div>
    </div>
  );
}
