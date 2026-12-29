"use client";

import React from "react";
import { Search, Car, Wrench, Calendar, Layers, Check } from "lucide-react";

interface HomeFormProps {
  year: string;
  setYear: (value: string) => void;
  make: string;
  setMake: (value: string) => void;
  model: string;
  setModel: (value: string) => void;
  part: string;
  setPart: (value: string) => void;
  handleSearch: () => void;
  initialData: {
    years: string[];
    makes: string[];
    models: Record<string, string[]>;
    parts: string[];
  };
}

const makeLogos: Record<string, string> = {
  AMC: "/car-logos/amc.png",
  Acura: "/car-logos/acura.png",
  ALFA: "/car-logos/alfa-romeo.png",
  Aston_Martin: "/car-logos/aston-martin.png",
  Audi: "/car-logos/audi.png",
  Austin: "/car-logos/austin.png",
  AutoCar: "/car-logos/autocar.png",
  Avanti: "/car-logos/avanti.png",
  BMW: "/car-logos/bmw.png",
  Bentley: "/car-logos/bentley.png",
  Buick: "/car-logos/buick.png",
  Cadillac: "/car-logos/cadillac.png",
  Chevy: "/car-logos/chevrolet.png",
  Chrysler: "/car-logos/chrysler.png",
  Citroen: "/car-logos/citroen.png",
  Daewoo: "/car-logos/daewoo.png",
  Daihatsu: "/car-logos/daihatsu.png",
  Delorean: "/car-logos/delorean.png",
  Dodge: "/car-logos/dodge.png",
  Eagle: "/car-logos/eagle.png",
  Ferrari: "/car-logos/ferrari.png",
  Fiat: "/car-logos/fiat.png",
  Fisker: "/car-logos/fisker.png",
  Ford: "/car-logos/ford.png",
  Genesis: "/car-logos/genesis.png",
  GMC: "/car-logos/gmc.png",
  Honda: "/car-logos/honda.png",
  Hudson: "/car-logos/hudson.png",
  Hummer: "/car-logos/hummer.png",
  Hyundai: "/car-logos/hyundai.png",
  Infiniti: "/car-logos/infiniti.png",
  Isuzu: "/car-logos/isuzu.png",
  Jaguar: "/car-logos/jaguar.png",
  Jeep: "/car-logos/jeep.png",
  Kia: "/car-logos/kia.png",
  Lamborghini: "/car-logos/lamborghini.png",
  LandRover: "/car-logos/land-rover.png",
  Lexus: "/car-logos/lexus.png",
  Lincoln: "/car-logos/lincoln.png",
  Lotus: "/car-logos/lotus.png",
  MG: "/car-logos/mg.png",
  Maserati: "/car-logos/maserati.png",
  Maybach: "/car-logos/maybach.png",
  Mazda: "/car-logos/mazda.png",
  McLaren: "/car-logos/mclaren.png",
  MercedesBenz: "/car-logos/mercedes-benz.png",
  Mercury: "/car-logos/mercury.png",
  Mini: "/car-logos/mini.png",
  Mitsubishi: "/car-logos/mitsubishi.png",
  Nissan: "/car-logos/nissan.png",
  Oldsmobile: "/car-logos/oldsmobile.png",
  Plymouth: "/car-logos/plymouth.png",
  Polestar: "/car-logos/polestar.png",
  Pontiac: "/car-logos/pontiac.png",
  Porsche: "/car-logos/porsche.png",
  Ram: "/car-logos/ram.png",
  Renault: "/car-logos/renault.png",
  RollsRoyce: "/car-logos/rolls-royce.png",
  Rover: "/car-logos/rover.png",
  Saab: "/car-logos/saab.png",
  Saturn: "/car-logos/saturn.png",
  Subaru: "/car-logos/subaru.png",
  Suzuki: "/car-logos/suzuki.png",
  Tesla: "/car-logos/tesla.png",
  Toyota: "/car-logos/toyota.png",
  Triumph: "/car-logos/triumph.png",
  Volkswagen: "/car-logos/volkswagen.png",
  Volvo: "/car-logos/volvo.png",
  Western: "/car-logos/western-star.png",
  Willys: "/car-logos/jeep.png",
  Winnebago: "/car-logos/winnebago.png",
  Yugo: "/car-logos/yugo.png",
};

export const HomeForm: React.FC<HomeFormProps> = ({
  year,
  setYear,
  make,
  setMake,
  model,
  setModel,
  part,
  setPart,
  handleSearch,
  initialData,
}) => {
  const modelsForMake = make ? initialData.models[make] || [] : [];
  const isComplete = Boolean(year && make && model && part);

  const steps = [
    { label: "Year", completed: Boolean(year) },
    { label: "Make", completed: Boolean(make) },
    { label: "Model", completed: Boolean(model) },
    { label: "Part", completed: Boolean(part) },
  ];

  return (
    <div className="w-full max-w-[420px] mx-auto p-5 sm:p-6 rounded-2xl bg-slate-900/70 backdrop-blur-md border border-white/20 shadow-2xl">
      {/* Header */}
      <div className="text-center mb-4">
        <h2 className="text-xl sm:text-2xl font-bold text-white tracking-tight">
          Find Auto Parts
        </h2>
        <p className="text-xs sm:text-sm text-blue-100/85 mt-0.5">
          Search our nationwide OEM inventory step by step
        </p>
      </div>

      {/* Progress Pills */}
      <div className="flex items-center justify-center gap-1.5 mb-4 flex-wrap">
        {steps.map((step) => (
          <span
            key={step.label}
            className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-semibold transition-colors ${
              step.completed
                ? "bg-emerald-500 text-white"
                : "bg-white/10 text-blue-100 border border-white/20"
            }`}
          >
            {step.completed && <Check className="w-3 h-3" />}
            {step.label}
          </span>
        ))}
      </div>

      {/* Form Fields */}
      <div className="space-y-3">
        {/* Year */}
        <div>
          <label
            htmlFor="vehicle-year"
            className="flex items-center gap-1.5 text-xs sm:text-sm font-medium text-white mb-1"
          >
            <Calendar className="w-4 h-4 text-blue-300" />
            Vehicle Year
          </label>
          <select
            id="vehicle-year"
            value={year}
            onChange={(e) => setYear(e.target.value)}
            className={`w-full px-3 py-2.5 rounded-lg text-sm font-medium text-slate-900 border focus:outline-none focus:ring-2 focus:ring-blue-500 transition-colors ${
              year ? "bg-sky-50 border-blue-400" : "bg-white border-slate-200"
            }`}
          >
            <option value="">Choose year</option>
            {initialData.years.map((y) => (
              <option key={y} value={y}>
                {y}
              </option>
            ))}
          </select>
        </div>

        {/* Make */}
        <div>
          <label
            htmlFor="vehicle-make"
            className="flex items-center gap-1.5 text-xs sm:text-sm font-medium text-white mb-1"
          >
            <Car className="w-4 h-4 text-blue-300" />
            Vehicle Make
          </label>
          <div className="flex items-center gap-2">
            <select
              id="vehicle-make"
              value={make}
              onChange={(e) => {
                setMake(e.target.value);
                setModel("");
              }}
              className={`flex-1 px-3 py-2.5 rounded-lg text-sm font-medium text-slate-900 border focus:outline-none focus:ring-2 focus:ring-blue-500 transition-colors ${
                make ? "bg-sky-50 border-blue-400" : "bg-white border-slate-200"
              }`}
            >
              <option value="">Choose make</option>
              {initialData.makes.map((m) => (
                <option key={m} value={m}>
                  {m.replace(/_/g, " ")}
                </option>
              ))}
            </select>
            {make && makeLogos[make] && (
              <div className="w-10 h-10 rounded-lg bg-white p-1.5 flex items-center justify-center shrink-0 shadow-sm">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={makeLogos[make]}
                  alt={`${make} logo`}
                  className="max-w-full max-h-full object-contain"
                />
              </div>
            )}
          </div>
        </div>

        {/* Model */}
        <div>
          <label
            htmlFor="vehicle-model"
            className="flex items-center gap-1.5 text-xs sm:text-sm font-medium text-white mb-1"
          >
            <Layers className="w-4 h-4 text-blue-300" />
            Vehicle Model
          </label>
          <select
            id="vehicle-model"
            value={model}
            disabled={!make}
            onChange={(e) => setModel(e.target.value)}
            className={`w-full px-3 py-2.5 rounded-lg text-sm font-medium text-slate-900 border focus:outline-none focus:ring-2 focus:ring-blue-500 transition-colors disabled:bg-slate-200 disabled:text-slate-500 disabled:cursor-not-allowed ${
              model ? "bg-sky-50 border-blue-400" : "bg-white border-slate-200"
            }`}
          >
            <option value="">{make ? "Choose model" : "Select make first"}</option>
            {modelsForMake.map((mod) => (
              <option key={mod} value={mod}>
                {mod}
              </option>
            ))}
          </select>
        </div>

        {/* Part */}
        <div>
          <label
            htmlFor="vehicle-part"
            className="flex items-center gap-1.5 text-xs sm:text-sm font-medium text-white mb-1"
          >
            <Wrench className="w-4 h-4 text-blue-300" />
            Select Part
          </label>
          <select
            id="vehicle-part"
            value={part}
            onChange={(e) => setPart(e.target.value)}
            className={`w-full px-3 py-2.5 rounded-lg text-sm font-medium text-slate-900 border focus:outline-none focus:ring-2 focus:ring-blue-500 transition-colors ${
              part ? "bg-sky-50 border-blue-400" : "bg-white border-slate-200"
            }`}
          >
            <option value="">Choose part</option>
            {initialData.parts.map((p) => (
              <option key={p} value={p}>
                {p}
              </option>
            ))}
          </select>
        </div>

        {/* Submit Button */}
        <button
          type="button"
          onClick={handleSearch}
          className={`w-full mt-2 py-3 px-4 rounded-xl font-bold text-sm sm:text-base text-white inline-flex items-center justify-center gap-2 shadow-lg transition-all duration-200 ${
            isComplete
              ? "bg-blue-600 hover:bg-blue-500 active:scale-[0.99]"
              : "bg-blue-600/90 hover:bg-blue-600"
          }`}
        >
          <Search className="w-4 h-4" />
          Search &amp; Get Free Quote
        </button>
      </div>
    </div>
  );
};
