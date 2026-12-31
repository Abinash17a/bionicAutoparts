"use client";

import React, { useEffect } from "react";
import { X, ShieldCheck, Truck, CheckCircle2, Send } from "lucide-react";

interface ModalSectionProps {
  modalVisible: boolean;
  searchedPart: {
    years: string[];
    makes: string[];
    models: string[];
    parts: string[];
  } | null;
  name: string;
  setName: (value: string) => void;
  contact: string;
  setContact: (value: string) => void;
  email: string;
  setEmail: (value: string) => void;
  zipCode: string;
  setZipCode: (value: string) => void;
  vin?: string;
  setVin?: (value: string) => void;
  handleSubmit: (event: React.FormEvent) => void;
  handleModalClose: () => void;
  isSubmitClicked: boolean;
}

export const ModalSection: React.FC<ModalSectionProps> = ({
  modalVisible,
  searchedPart,
  name,
  setName,
  contact,
  setContact,
  email,
  setEmail,
  zipCode,
  setZipCode,
  vin = "",
  setVin,
  handleSubmit,
  handleModalClose,
  isSubmitClicked,
}) => {
  useEffect(() => {
    if (!modalVisible) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") handleModalClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [modalVisible, handleModalClose]);

  if (!modalVisible) return null;

  const titleText = [
    searchedPart?.years.join(", "),
    searchedPart?.makes.join(", "),
    searchedPart?.models.join(", "),
    searchedPart?.parts.join(", "),
  ]
    .filter(Boolean)
    .join(" ");

  return (
    <div
      className="fixed inset-0 z-[1300] bg-slate-950/75 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby="home-quote-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) handleModalClose();
      }}
    >
      <div className="relative w-full max-w-lg bg-white rounded-2xl shadow-2xl border border-slate-200 overflow-hidden my-auto">
        {/* Header */}
        <div className="bg-gradient-to-r from-[#023047] to-blue-900 text-white px-6 py-4 flex items-start justify-between gap-3">
          <div>
            <span className="inline-block text-[11px] font-semibold uppercase tracking-wider text-emerald-300 mb-0.5">
              Fast Fitment &amp; Pricing Quote
            </span>
            <h2
              id="home-quote-modal-title"
              className="text-lg sm:text-xl font-extrabold leading-snug break-words"
            >
              {titleText || "Request Auto Part Quote"}
            </h2>
          </div>
          <button
            type="button"
            aria-label="Close quote modal"
            onClick={handleModalClose}
            className="p-1.5 rounded-lg text-blue-100 hover:text-white hover:bg-white/10 transition-colors shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="p-6 space-y-3.5">
          <div>
            <label htmlFor="modal-name" className="block text-xs font-semibold text-slate-700 mb-1">
              Full Name *
            </label>
            <input
              id="modal-name"
              type="text"
              required
              autoComplete="name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. John Doe"
              className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label htmlFor="modal-phone" className="block text-xs font-semibold text-slate-700 mb-1">
                Phone Number *
              </label>
              <input
                id="modal-phone"
                type="tel"
                required
                autoComplete="tel"
                value={contact}
                onChange={(e) => {
                  let value = e.target.value.replace(/\D/g, "");
                  if (value.startsWith("1") && value.length > 10) {
                    value = value.substring(0, 11);
                  } else {
                    value = value.substring(0, 10);
                  }
                  setContact(value);
                }}
                placeholder="(555) 123-4567"
                className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>
            <div>
              <label htmlFor="modal-zip" className="block text-xs font-semibold text-slate-700 mb-1">
                Shipping Zip Code *
              </label>
              <input
                id="modal-zip"
                type="text"
                required
                autoComplete="postal-code"
                value={zipCode}
                onChange={(e) => setZipCode(e.target.value)}
                placeholder="e.g. 90210"
                className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>
          </div>

          <div>
            <label htmlFor="modal-email" className="block text-xs font-semibold text-slate-700 mb-1">
              Email Address *
            </label>
            <input
              id="modal-email"
              type="email"
              required
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>

          {setVin && (
            <div>
              <label htmlFor="modal-vin" className="block text-xs font-semibold text-slate-700 mb-1">
                17-Digit VIN (Optional for Exact Fitment Match)
              </label>
              <input
                id="modal-vin"
                type="text"
                maxLength={17}
                value={vin}
                onChange={(e) => setVin(e.target.value.toUpperCase())}
                placeholder="Optional — speeds up Hollander verification"
                className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm text-slate-900 font-mono uppercase focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>
          )}

          <div className="pt-2 space-y-2.5">
            <button
              type="submit"
              disabled={isSubmitClicked}
              className="w-full inline-flex items-center justify-center gap-2 py-3 px-5 rounded-xl bg-blue-600 hover:bg-blue-700 disabled:bg-slate-400 text-white font-bold text-base shadow-lg transition-colors cursor-pointer"
            >
              <Send className="w-4 h-4" />
              {isSubmitClicked ? "Submitting..." : "Get Free Availability & Quote"}
            </button>
            <button
              type="button"
              onClick={handleModalClose}
              className="w-full py-2.5 px-5 rounded-xl border border-slate-300 bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold text-sm transition-colors"
            >
              Cancel
            </button>
          </div>

          <div className="pt-3 border-t border-slate-100 grid grid-cols-3 gap-2 text-[11px] text-slate-600">
            <span className="flex items-center justify-center gap-1">
              <ShieldCheck className="w-3.5 h-3.5 text-blue-600 shrink-0" />
              6-Mo Warranty
            </span>
            <span className="flex items-center justify-center gap-1">
              <Truck className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
              US Freight
            </span>
            <span className="flex items-center justify-center gap-1">
              <CheckCircle2 className="w-3.5 h-3.5 text-amber-600 shrink-0" />
              VIN Verified
            </span>
          </div>
        </form>
      </div>
    </div>
  );
};
