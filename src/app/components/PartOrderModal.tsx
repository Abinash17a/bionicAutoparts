"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ShoppingBag,
  X,
  ShieldCheck,
  Truck,
  CheckCircle2,
  Lock,
} from "lucide-react";
import { toast } from "react-toastify";
import { getStoredAttribution } from "@/lib/attribution/clientAttribution";
import { setGoogleAdsEnhancedUserData } from "@/lib/attribution/googleAdsConversion";

interface PartOrderModalProps {
  item: {
    id: string;
    year: number;
    make: string;
    model: string;
    partName: string;
    priceFormatted: string;
    price: number;
    warranty: string;
    shipping: string;
    availability: string;
  };
}

export default function PartOrderModal({ item }: PartOrderModalProps) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const [name, setName] = useState("");
  const [contact, setContact] = useState("");
  const [email, setEmail] = useState("");
  const [address, setAddress] = useState("");
  const [city, setCity] = useState("");
  const [stateCode, setStateCode] = useState("");
  const [zipCode, setZipCode] = useState("");
  const [deliveryType, setDeliveryType] = useState<"Commercial Shop" | "Residential">(
    "Commercial Shop"
  );
  const [vin, setVin] = useState("");

  const isOutOfStock = item.availability.toLowerCase().includes("out");

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);

    const shippingLine = [address.trim(), city.trim(), stateCode.trim().toUpperCase(), zipCode.trim()]
      .filter(Boolean)
      .join(", ");

    const searchedPartFormatted = [
      `[ONLINE ORDER RESERVATION — ${item.priceFormatted}]`,
      `${item.year} ${item.make} ${item.model} ${item.partName}`,
      `Stock: ${item.id}`,
      `Delivery: ${deliveryType} (${shippingLine})`,
      vin.trim() ? `Buyer VIN: ${vin.trim()}` : "",
    ]
      .filter(Boolean)
      .join(" | ");

    try {
      const response = await fetch("/api/saveSubmission", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name,
          contact,
          email,
          zipCode,
          searchedPartFormatted,
          attribution: getStoredAttribution(),
        }),
      });

      if (response.ok) {
        setGoogleAdsEnhancedUserData({ email, phone: contact, name, zipCode });
        toast.success("Order reservation received! Sending your VIN-verified invoice shortly.");
        setOpen(false);
        router.push("/confirmation");
      } else {
        toast.error("Could not submit order. Please call (617) 318-7948 for instant checkout.");
      }
    } catch (err) {
      console.error(err);
      toast.error("Could not submit order. Please call (617) 318-7948 for instant checkout.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <>
      <button
        type="button"
        disabled={isOutOfStock}
        onClick={() => setOpen(true)}
        className="w-full inline-flex items-center justify-center gap-2 py-4 px-6 rounded-xl bg-emerald-600 hover:bg-emerald-700 disabled:bg-slate-400 text-white font-extrabold text-base shadow-lg hover:shadow-xl transition-all cursor-pointer"
      >
        <ShoppingBag className="w-5 h-5" />
        {isOutOfStock
          ? "Currently Out of Stock"
          : `Buy / Reserve Online — ${item.priceFormatted}`}
      </button>

      {open && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 backdrop-blur-sm p-4 overflow-y-auto"
          role="dialog"
          aria-modal="true"
          aria-label="Online Order Reservation"
        >
          <div className="relative w-full max-w-xl bg-white rounded-2xl shadow-2xl border border-slate-200 overflow-hidden my-auto">
            {/* Header */}
            <div className="bg-slate-900 text-white px-6 py-4 flex items-center justify-between">
              <div>
                <span className="text-[11px] font-semibold uppercase tracking-wider text-emerald-400 block">
                  Secure Online Reservation • Stock #{item.id}
                </span>
                <h3 className="text-lg font-bold leading-snug">
                  {item.year} {item.make} {item.model} {item.partName}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setOpen(false)}
                aria-label="Close order modal"
                className="p-1.5 rounded-lg text-slate-300 hover:text-white hover:bg-white/10 transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Order Summary Bar */}
            <div className="bg-slate-50 border-b border-slate-200 px-6 py-3 flex flex-wrap items-center justify-between gap-2 text-xs">
              <div className="flex items-center gap-3 text-slate-600">
                <span className="inline-flex items-center gap-1">
                  <ShieldCheck className="w-4 h-4 text-blue-600" />
                  6-Month Warranty
                </span>
                <span className="inline-flex items-center gap-1">
                  <Truck className="w-4 h-4 text-emerald-600" />
                  Free US Commercial Freight
                </span>
              </div>
              <div className="text-right">
                <span className="text-slate-500 mr-1.5">Total:</span>
                <span className="text-base font-black text-slate-900">
                  {item.priceFormatted}
                </span>
              </div>
            </div>

            {/* Form */}
            <form onSubmit={handleSubmit} className="p-6 space-y-3.5">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Full Name *
                  </label>
                  <input
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="John Doe"
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Phone Number *
                  </label>
                  <input
                    type="tel"
                    required
                    value={contact}
                    onChange={(e) => setContact(e.target.value)}
                    placeholder="(555) 000-0000"
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Email for Invoice & Tracking *
                  </label>
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@example.com"
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Delivery Destination *
                  </label>
                  <select
                    value={deliveryType}
                    onChange={(e) =>
                      setDeliveryType(e.target.value as "Commercial Shop" | "Residential")
                    }
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm text-slate-900 bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
                  >
                    <option value="Commercial Shop">Commercial Repair Shop</option>
                    <option value="Residential">Residential Address</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Shipping Street Address *
                </label>
                <input
                  type="text"
                  required
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                  placeholder="123 Main St (or Mechanic Shop Name & Address)"
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                />
              </div>

              <div className="grid grid-cols-3 gap-2.5">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    City *
                  </label>
                  <input
                    type="text"
                    required
                    value={city}
                    onChange={(e) => setCity(e.target.value)}
                    placeholder="Dallas"
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    State *
                  </label>
                  <input
                    type="text"
                    required
                    maxLength={2}
                    value={stateCode}
                    onChange={(e) => setStateCode(e.target.value.toUpperCase())}
                    placeholder="TX"
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm text-slate-900 uppercase focus:outline-none focus:ring-2 focus:ring-emerald-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    ZIP Code *
                  </label>
                  <input
                    type="text"
                    required
                    value={zipCode}
                    onChange={(e) => setZipCode(e.target.value)}
                    placeholder="75201"
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Your Vehicle 17-Digit VIN (Recommended for 100% Fitment Match)
                </label>
                <input
                  type="text"
                  maxLength={17}
                  value={vin}
                  onChange={(e) => setVin(e.target.value.toUpperCase())}
                  placeholder="Optional — we verify exact interchange before billing"
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm text-slate-900 font-mono uppercase focus:outline-none focus:ring-2 focus:ring-emerald-500"
                />
              </div>

              <div className="p-3 rounded-xl bg-blue-50 border border-blue-200 text-xs text-blue-950 flex items-start gap-2">
                <CheckCircle2 className="w-4 h-4 text-blue-600 shrink-0 mt-0.5" />
                <span>
                  <strong>No charge until VIN fitment is confirmed:</strong> We hold Stock #{item.id} for you and email/text your secure payment link (Card, PayPal, or Zelle) once fitment is verified.
                </span>
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="w-full py-3.5 px-6 rounded-xl bg-emerald-600 hover:bg-emerald-700 disabled:bg-slate-400 text-white font-bold text-sm shadow-lg transition-colors flex items-center justify-center gap-2"
              >
                <Lock className="w-4 h-4" />
                {submitting
                  ? "Reserving Stock..."
                  : `Confirm Order Reservation — ${item.priceFormatted}`}
              </button>

              <p className="text-[11px] text-center text-slate-500">
                Protected by our{" "}
                <Link href="/refunds" className="text-blue-600 hover:underline font-medium">
                  6-Month Replacement Warranty &amp; 30-Day Return Policy
                </Link>
                .
              </p>
            </form>
          </div>
        </div>
      )}
    </>
  );
}
