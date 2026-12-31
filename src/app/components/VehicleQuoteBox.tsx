"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { Shield, Truck, CheckCircle2, Send } from "lucide-react";
import { toast } from "react-toastify";
import { getStoredAttribution } from "@/lib/attribution/clientAttribution";
import { setGoogleAdsEnhancedUserData } from "@/lib/attribution/googleAdsConversion";

interface VehicleQuoteBoxProps {
  vehicleDetails?: {
    year?: string | number;
    make?: string;
    model?: string;
    category?: string;
    partName?: string;
  };
  compact?: boolean;
}

function getPartPlaceholder(category?: string): string {
  const c = (category || "").toLowerCase();
  if (c.includes("interior")) return "e.g. Driver Seat, Dashboard, Center Console, Door Panel";
  if (c.includes("body")) return "e.g. Front Bumper, Left Fender, Hood, Headlight";
  if (c.includes("electric")) return "e.g. ECU / PCM, Alternator, Wiring Harness, ABS Module";
  if (c.includes("drivetrain") || c.includes("axle")) return "e.g. Rear Differential, Transfer Case, Driveshaft, Axle";
  if (c.includes("steering") || c.includes("suspension")) return "e.g. Steering Rack, Strut Assembly, Control Arm, Subframe";
  if (c.includes("brake") || c.includes("wheel")) return "e.g. ABS Pump, Brake Caliper, Alloy Wheel, Spindle";
  if (c.includes("engine")) return "e.g. Complete Engine Assembly, Cylinder Head, Turbo";
  if (c.includes("transmission")) return "e.g. Automatic Transmission, Manual Gearbox, Transfer Case";
  return "e.g. Engine, Transmission, Driver Seat, Front Bumper";
}

function getDefaultPartNeeded(category?: string, partName?: string): string {
  if (partName) return partName;
  const c = (category || "").toLowerCase();
  if (c.includes("engine")) return "Complete Engine Assembly";
  if (c.includes("transmission")) return "Complete Transmission Assembly";
  return "";
}

export default function VehicleQuoteBox({ vehicleDetails, compact = false }: VehicleQuoteBoxProps) {
  const router = useRouter();
  const [year, setYear] = useState(vehicleDetails?.year ? String(vehicleDetails.year) : "");
  const [make, setMake] = useState(vehicleDetails?.make || "");
  const [model, setModel] = useState(vehicleDetails?.model || "");
  const [partNeeded, setPartNeeded] = useState(
    getDefaultPartNeeded(vehicleDetails?.category, vehicleDetails?.partName)
  );
  const [name, setName] = useState("");
  const [contact, setContact] = useState("");
  const [email, setEmail] = useState("");
  const [zipCode, setZipCode] = useState("");
  const [vin, setVin] = useState("");
  const [notes, setNotes] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const needsVehicleInputs = !vehicleDetails?.year || !vehicleDetails?.make || !vehicleDetails?.model;
  const needsPartInput = !vehicleDetails?.partName;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);

    const vehicleStr = [
      year.trim() || vehicleDetails?.year,
      make.trim() || vehicleDetails?.make,
      model.trim() || vehicleDetails?.model,
    ]
      .filter(Boolean)
      .join(" ")
      .replace(/\s+/g, " ");

    const cleanPart = (partNeeded.trim() || vehicleDetails?.partName || vehicleDetails?.category || "").replace(
      /\s+/g,
      " "
    );
    const categoryLabel =
      vehicleDetails?.category &&
      !cleanPart.toLowerCase().includes(vehicleDetails.category.toLowerCase())
        ? ` (${vehicleDetails.category})`
        : "";

    const formattedVehicle = `${vehicleStr} — Part: ${cleanPart}${categoryLabel}`.trim();

    const searchedPartFormatted = [
      formattedVehicle,
      vin.trim() ? `VIN: ${vin.trim()}` : "",
      notes.trim() ? `Notes: ${notes.trim()}` : "",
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
        toast.success("Quote request received! Our parts team is checking live interchange.");
        router.push("/confirmation");
      } else {
        toast.error("Error submitting request. Please call us at (617) 318-7948.");
      }
    } catch (err) {
      console.error(err);
      toast.error("Error submitting request. Please call us at (617) 318-7948.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      id="quote-form"
      className={`bg-gradient-to-br from-slate-900 to-blue-950 text-white rounded-2xl shadow-2xl border border-blue-700/70 scroll-mt-24 ${
        compact ? "p-5 md:p-6" : "p-6 md:p-8"
      }`}
    >
      <div className={compact ? "mb-4" : "mb-6"}>
        <span className="inline-block px-3 py-1 rounded-full text-xs font-semibold bg-emerald-500/20 text-emerald-300 border border-emerald-400/30 mb-2">
          Instant Fitment & Pricing • 6-Month Warranty
        </span>
        <h3 className={`${compact ? "text-xl md:text-2xl" : "text-2xl"} font-bold text-white mb-1.5`}>
          {vehicleDetails?.year && vehicleDetails?.make
            ? `Request Exact Quote: ${vehicleDetails.year} ${vehicleDetails.make} ${vehicleDetails.model || ""}`
            : vehicleDetails?.make && vehicleDetails?.category
            ? `Get a Fast ${vehicleDetails.make} ${vehicleDetails.category} Quote`
            : vehicleDetails?.category
            ? `Get a Fast ${vehicleDetails.category} Quote`
            : "Request Vehicle Part & Fitment Quote"}
        </h3>
        {!compact && (
          <p className="text-blue-200 text-sm leading-relaxed">
            Need a specific VIN match, engine code verification, or freight quote to your zip code? Submit your details below for instant priority processing.
          </p>
        )}
      </div>

      <form method="POST" onSubmit={handleSubmit} className={compact ? "space-y-3" : "space-y-4"}>
        {needsVehicleInputs && (
          <div className="grid grid-cols-3 gap-2.5">
            <div>
              <label className="block text-xs font-medium text-blue-200 mb-1">Year *</label>
              <input
                type="text"
                inputMode="numeric"
                maxLength={4}
                required
                value={year}
                onChange={(e) => setYear(e.target.value.replace(/[^0-9]/g, ""))}
                placeholder="e.g. 2018"
                className="w-full px-3 py-2 rounded-lg bg-slate-800/90 border border-slate-700 text-white placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-blue-200 mb-1">Make *</label>
              <input
                type="text"
                required
                value={make}
                onChange={(e) => setMake(e.target.value)}
                placeholder="e.g. Ford"
                className="w-full px-3 py-2 rounded-lg bg-slate-800/90 border border-slate-700 text-white placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-blue-200 mb-1">Model *</label>
              <input
                type="text"
                required
                value={model}
                onChange={(e) => setModel(e.target.value)}
                placeholder="e.g. F-150"
                className="w-full px-3 py-2 rounded-lg bg-slate-800/90 border border-slate-700 text-white placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500 text-sm"
              />
            </div>
          </div>
        )}

        {needsPartInput && (
          <div>
            <label className="block text-xs font-medium text-blue-200 mb-1">
              Specific Part Needed *
            </label>
            <input
              type="text"
              required
              value={partNeeded}
              onChange={(e) => setPartNeeded(e.target.value)}
              placeholder={getPartPlaceholder(vehicleDetails?.category)}
              className="w-full px-3.5 py-2.5 rounded-lg bg-slate-800/90 border border-blue-500/50 text-white placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500 text-sm"
            />
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-medium text-blue-200 mb-1">Your Full Name *</label>
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. John Doe"
              className="w-full px-3.5 py-2.5 rounded-lg bg-slate-800/80 border border-slate-700 text-white placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-blue-200 mb-1">Phone Number *</label>
            <input
              type="tel"
              required
              value={contact}
              onChange={(e) => setContact(e.target.value)}
              placeholder="(555) 000-0000"
              className="w-full px-3.5 py-2.5 rounded-lg bg-slate-800/80 border border-slate-700 text-white placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500 text-sm"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-medium text-blue-200 mb-1">Email Address *</label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              className="w-full px-3.5 py-2.5 rounded-lg bg-slate-800/80 border border-slate-700 text-white placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-blue-200 mb-1">Shipping Zip Code *</label>
            <input
              type="text"
              required
              value={zipCode}
              onChange={(e) => setZipCode(e.target.value)}
              placeholder="e.g. 90210"
              className="w-full px-3.5 py-2.5 rounded-lg bg-slate-800/80 border border-slate-700 text-white placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500 text-sm"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-medium text-blue-200 mb-1">VIN (Optional for 100% Fitment)</label>
            <input
              type="text"
              maxLength={17}
              value={vin}
              onChange={(e) => setVin(e.target.value.toUpperCase())}
              placeholder="17-Digit VIN (Optional)"
              className="w-full px-3.5 py-2.5 rounded-lg bg-slate-800/80 border border-slate-700 text-white placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500 text-sm uppercase font-mono"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-blue-200 mb-1">Engine Size / Trim / Notes</label>
            <input
              type="text"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="e.g. 3.5L V6, Automatic, 4WD"
              className="w-full px-3.5 py-2.5 rounded-lg bg-slate-800/80 border border-slate-700 text-white placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500 text-sm"
            />
          </div>
        </div>

        <button
          type="submit"
          disabled={submitting}
          className="w-full mt-2 py-3.5 px-6 rounded-lg bg-blue-600 hover:bg-blue-500 disabled:bg-slate-700 text-white font-bold text-base transition-colors shadow-lg flex items-center justify-center gap-2"
        >
          {submitting ? (
            "Checking Live Inventory..."
          ) : (
            <>
              <Send className="w-4 h-4" />
              Get Free Quote & Availability
            </>
          )}
        </button>
      </form>

      <div className={`${compact ? "mt-4 pt-3" : "mt-6 pt-4"} border-t border-slate-800 grid grid-cols-3 gap-2 text-[11px] sm:text-xs text-blue-200`}>
        <div className="flex items-center gap-1.5">
          <Shield className="w-4 h-4 text-blue-400 shrink-0" />
          <span>6-Month Warranty</span>
        </div>
        <div className="flex items-center gap-1.5">
          <Truck className="w-4 h-4 text-emerald-400 shrink-0" />
          <span>US Freight</span>
        </div>
        <div className="flex items-center gap-1.5">
          <CheckCircle2 className="w-4 h-4 text-amber-400 shrink-0" />
          <span>VIN Verified</span>
        </div>
      </div>
    </div>
  );
}
