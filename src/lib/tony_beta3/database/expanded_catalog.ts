/**
 * Expanded US automotive catalog for Tony Beta 3.
 * Merges the core default catalog with the full US vehicle & parts dataset
 * in src/app/data/initialData.ts plus everyday make/model/part aliases.
 */

import initialData from "@/app/data/initialData";
import {
  DEFAULT_MANUFACTURERS,
  DEFAULT_MODELS,
  DEFAULT_PARTS,
  DEFAULT_PART_SYNONYMS,
  ManufacturerRecord,
  ModelRecord,
  PartRecord,
  PartSynonymRecord,
} from "./default_catalog";

const MAKE_CANONICAL_MAP: Record<string, string> = {
  ALFA: "Alfa Romeo",
  Aston_Martin: "Aston Martin",
  Chevy: "Chevrolet",
  LandRover: "Land Rover",
  MercedesBenz: "Mercedes-Benz",
  RollsRoyce: "Rolls-Royce",
  AutoCar: "Autocar",
  Western: "Western Star",
};

// Common shorthand aliases mapped to canonical manufacturer names
export const MANUFACTURER_ALIASES: Array<{ alias: string; canonical: string }> = [
  { alias: "chevy", canonical: "Chevrolet" },
  { alias: "vw", canonical: "Volkswagen" },
  { alias: "mercedes", canonical: "Mercedes-Benz" },
  { alias: "merc", canonical: "Mercedes-Benz" },
  { alias: "benz", canonical: "Mercedes-Benz" },
  { alias: "mb", canonical: "Mercedes-Benz" },
  { alias: "alfa", canonical: "Alfa Romeo" },
  { alias: "landrover", canonical: "Land Rover" },
  { alias: "range rover", canonical: "Land Rover" },
  { alias: "rolls", canonical: "Rolls-Royce" },
  { alias: "bimmer", canonical: "BMW" },
  { alias: "beemer", canonical: "BMW" },
  { alias: "caddy", canonical: "Cadillac" },
  { alias: "subie", canonical: "Subaru" },
  { alias: "mitsu", canonical: "Mitsubishi" },
  { alias: "dodge ram", canonical: "Ram" },
  { alias: "scion", canonical: "Toyota" },
];

// Extra high-frequency modern US models that may be abbreviated or missing in older lists
const EXTRA_POPULAR_MODELS: Array<{ make: string; models: string[] }> = [
  { make: "Ram", models: ["1500", "2500", "3500", "ProMaster", "ProMaster City", "TRX", "Classic"] },
  { make: "Dodge", models: ["Charger", "Challenger", "Durango", "Journey", "Grand Caravan", "Caravan", "Dart", "Hornet", "Ram 1500", "Ram 2500", "Ram 3500", "Dakota", "Nitro", "Avenger", "Caliber", "Magnum"] },
  { make: "GMC", models: ["Sierra", "Sierra 1500", "Sierra 2500", "Sierra 3500", "Yukon", "Yukon XL", "Acadia", "Terrain", "Canyon", "Savana", "Envoy", "Hummer EV"] },
  { make: "Chevrolet", models: ["Silverado 1500", "Silverado 2500", "Silverado 3500", "Colorado", "Traverse", "Trax", "Trailblazer", "Blazer", "Cruze", "Spark", "Sonic", "Volt", "Bolt", "Express", "Avalanche", "S10"] },
  { make: "Ford", models: ["F-150", "F-250", "F-350", "F-450", "Ranger", "Bronco", "Bronco Sport", "Maverick", "Expedition", "Transit", "Transit Connect", "Flex", "Taurus", "Fiesta", "EcoSport", "Mach-E", "Crown Victoria", "Excursion"] },
  { make: "Toyota", models: ["Tundra", "Tacoma", "4Runner", "Sequoia", "Land Cruiser", "Venza", "Avalon", "C-HR", "Corolla Cross", "Yaris", "Matrix", "FJ Cruiser", "GR86", "Supra", "Crown", "bZ4X"] },
  { make: "Honda", models: ["Passport", "Insight", "Element", "S2000", "Crosstour", "Prelude", "Prologue", "CR-Z", "Clarity"] },
  { make: "Nissan", models: ["Frontier", "Titan", "Murano", "Maxima", "Versa", "Kicks", "Armada", "Xterra", "Quest", "Leaf", "Juke", "350Z", "370Z", "Z", "GT-R", "NV200", "Ariya"] },
  { make: "Subaru", models: ["Outback", "Forester", "Crosstrek", "Impreza", "Legacy", "WRX", "STI", "Ascent", "BRZ", "Baja", "Tribeca", "Solterra"] },
  { make: "Mazda", models: ["Mazda3", "Mazda6", "CX-3", "CX-30", "CX-5", "CX-50", "CX-7", "CX-9", "CX-90", "MX-5", "Miata", "RX-8", "Tribute", "MPV"] },
  { make: "Mercedes-Benz", models: ["C300", "C350", "C250", "C-Class", "E350", "E300", "E-Class", "S550", "S560", "S-Class", "A220", "CLA250", "GLA250", "GLB250", "GLC300", "GLE350", "GLS450", "GL450", "ML350", "G550", "G-Class", "Sprinter", "Metris"] },
  { make: "Volkswagen", models: ["Jetta", "Passat", "Tiguan", "Atlas", "Golf", "GTI", "Beetle", "Taos", "Arteon", "CC", "Touareg", "ID.4", "Routan"] },
  { make: "Lexus", models: ["RX350", "RX300", "RX450h", "ES350", "ES300h", "IS250", "IS300", "IS350", "NX300", "NX350", "GX460", "GX470", "LX570", "GS350", "LS460", "LS500", "UX250h", "RC350", "CT200h"] },
  { make: "Acura", models: ["MDX", "RDX", "TLX", "ILX", "TSX", "TL", "RLX", "Integra", "RSX", "ZDX", "NSX"] },
  { make: "Infiniti", models: ["Q50", "Q60", "QX50", "QX55", "QX60", "QX70", "QX80", "G35", "G37", "FX35", "M37", "JX35"] },
  { make: "Hyundai", models: ["Palisade", "Venue", "Veloster", "Accent", "Ioniq", "Ioniq 5", "Ioniq 6", "Santa Cruz", "Genesis", "Azera", "Veracruz"] },
  { make: "Kia", models: ["Telluride", "K5", "Seltos", "Carnival", "Stinger", "Niro", "Rio", "Sedona", "Cadenza", "EV6", "EV9"] },
  { make: "Jeep", models: ["Compass", "Renegade", "Gladiator", "Patriot", "Liberty", "Commander", "Wagoneer", "Grand Wagoneer"] },
  { make: "Tesla", models: ["Model 3", "Model Y", "Model S", "Model X", "Cybertruck"] },
  { make: "Volvo", models: ["XC90", "XC60", "XC40", "S60", "S90", "V60", "V90", "S40", "XC70", "C30"] },
  { make: "Chrysler", models: ["300", "Pacifica", "Town & Country", "200", "Sebring", "PT Cruiser", "Voyager", "Crossfire"] },
  { make: "Cadillac", models: ["Escalade", "XT4", "XT5", "XT6", "CT4", "CT5", "CTS", "ATS", "SRX", "XTS", "DTS", "DeVille", "Lyriq"] },
  { make: "Buick", models: ["Enclave", "Encore", "Encore GX", "Envision", "LaCrosse", "Regal", "Verano", "Lucerne", "LeSabre", "Century"] },
  { make: "Lincoln", models: ["Navigator", "Aviator", "Nautilus", "Corsair", "MKZ", "MKX", "MKC", "MKS", "Town Car", "Continental"] },
  { make: "Mitsubishi", models: ["Outlander", "Outlander Sport", "Eclipse Cross", "Eclipse", "Lancer", "Mirage", "Galant", "Endeavor", "Montero"] },
  { make: "Land Rover", models: ["Range Rover", "Range Rover Sport", "Range Rover Evoque", "Range Rover Velar", "Discovery", "Discovery Sport", "Defender", "LR3", "LR4", "Freelander"] },
  { make: "Porsche", models: ["Cayenne", "Macan", "Panamera", "911", "Boxster", "Cayman", "Taycan"] },
  { make: "Mini", models: ["Cooper", "Countryman", "Clubman", "Paceman"] },
  { make: "Genesis", models: ["G70", "G80", "G90", "GV70", "GV80", "GV60"] },
];

const EXTRA_PART_SYNONYMS: Array<{ canonical: string; synonyms: string[] }> = [
  { canonical: "engine", synonyms: ["motor", "engine assembly", "long block", "short block", "complete engine", "used engine", "powerplant"] },
  { canonical: "transmission", synonyms: ["tranny", "trans", "gearbox", "transmission assembly", "auto trans", "automatic transmission", "manual transmission", "cvt", "cvt transmission", "transaxle"] },
  { canonical: "transfer case", synonyms: ["t-case", "tcase", "transfercase", "4wd transfer case"] },
  { canonical: "differential", synonyms: ["diff", "rear diff", "front diff", "rear differential", "front differential", "carrier assembly", "rear end"] },
  { canonical: "axle", synonyms: ["axle assembly", "rear axle", "front axle", "cv axle", "axle shaft", "half shaft"] },
  { canonical: "engine computer", synonyms: ["ecu", "ecm", "pcm", "engine control module", "powertrain control module", "car computer"] },
  { canonical: "transmission computer", synonyms: ["tcm", "tcu", "transmission control module"] },
  { canonical: "abs module", synonyms: ["abs pump", "abs brake pump", "anti lock brake pump", "abs control module"] },
  { canonical: "ac compressor", synonyms: ["a/c compressor", "air conditioning compressor", "ac pump"] },
  { canonical: "alternator", synonyms: ["alt", "charging generator"] },
  { canonical: "starter", synonyms: ["starter motor"] },
  { canonical: "turbo", synonyms: ["turbocharger", "supercharger", "turbo assembly"] },
  { canonical: "radiator", synonyms: ["rad", "cooling radiator"] },
  { canonical: "steering rack", synonyms: ["rack and pinion", "power steering rack", "steering gear"] },
  { canonical: "catalytic converter", synonyms: ["cat", "cat converter"] },
  { canonical: "cylinder head", synonyms: ["head", "engine head"] },
  { canonical: "instrument cluster", synonyms: ["speedometer", "gauge cluster", "dash cluster", "odometer"] },
  { canonical: "headlight", synonyms: ["headlamp", "head light", "head lamp", "front light"] },
  { canonical: "taillight", synonyms: ["tail lamp", "tail light", "rear light", "brake light"] },
  { canonical: "mirror", synonyms: ["side mirror", "wing mirror", "door mirror", "side view mirror", "rear view mirror"] },
  { canonical: "bumper", synonyms: ["front bumper", "rear bumper", "bumper cover", "bumper assembly"] },
  { canonical: "door", synonyms: ["front door", "rear door", "driver door", "passenger door", "sliding door", "door shell"] },
  { canonical: "tailgate", synonyms: ["liftgate", "hatch", "trunk lid", "decklid", "rear hatch"] },
  { canonical: "seat", synonyms: ["driver seat", "passenger seat", "front seat", "rear seat", "bench seat"] },
  { canonical: "wheel", synonyms: ["rim", "alloy wheel", "steel wheel"] },
  { canonical: "drive shaft", synonyms: ["driveshaft", "prop shaft", "propeller shaft"] },
];

function slugify(value: string): string {
  return value
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

function cleanInitialDataModelName(rawModel: string, rawMakeKey: string, canonicalMake: string): string | null {
  let cleaned = rawModel
    .replace(/\([^)]*\)/g, " ") // remove "(1980 Up)", "(incl STS)", etc.
    .replace(/\s+/g, " ")
    .trim();

  if (!cleaned || /\bother\b/i.test(cleaned)) return null;

  // Strip leading make name prefixes like "BMW 330i" -> "330i" or "Chevy Malibu" -> "Malibu"
  const prefixes = [
    rawMakeKey.replace(/_/g, " "),
    canonicalMake,
    canonicalMake.split(" ")[0],
  ].filter(Boolean);

  for (const prefix of prefixes) {
    const escaped = prefix.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    const re = new RegExp(`^${escaped}\\s+`, "i");
    if (re.test(cleaned)) {
      cleaned = cleaned.replace(re, "").trim();
      break;
    }
  }

  cleaned = cleaned.replace(/,\s*/g, " ").replace(/\s+/g, " ").trim();
  if (!cleaned || cleaned.length < 2) return null;
  // Skip noisy descriptions with too many words
  if (cleaned.split(" ").length > 4) return null;
  return cleaned;
}

export interface ExpandedCatalogBundle {
  manufacturers: ManufacturerRecord[];
  models: ModelRecord[];
  parts: PartRecord[];
  synonyms: PartSynonymRecord[];
}

let cachedBundle: ExpandedCatalogBundle | null = null;

export function getExpandedStaticCatalog(): ExpandedCatalogBundle {
  if (cachedBundle) return cachedBundle;

  const mfgByLower = new Map<string, ManufacturerRecord>();
  const manufacturers: ManufacturerRecord[] = [];

  const addManufacturer = (name: string, idOverride?: string): ManufacturerRecord => {
    const clean = name.trim();
    const key = clean.toLowerCase();
    const existing = mfgByLower.get(key);
    if (existing) return existing;
    const record: ManufacturerRecord = {
      id: idOverride || `mfg_${slugify(clean)}`,
      name: clean,
      slug: slugify(clean),
      canonical_name: clean,
    };
    mfgByLower.set(key, record);
    manufacturers.push(record);
    return record;
  };

  // 1. Seed default manufacturers first
  for (const m of DEFAULT_MANUFACTURERS) {
    addManufacturer(m.name, m.id);
  }

  // 2. Add all makes from initialData
  for (const rawMake of initialData.makes) {
    const canonical = MAKE_CANONICAL_MAP[rawMake] || rawMake.replace(/_/g, " ");
    addManufacturer(canonical);
  }

  // 3. Add models (default + extra popular + initialData)
  const models: ModelRecord[] = [];
  const modelKeySet = new Set<string>();

  const addModel = (mfgId: string, modelName: string, idOverride?: string) => {
    const clean = modelName.trim();
    if (!clean) return;
    const dedupKey = `${mfgId}::${clean.toLowerCase()}`;
    if (modelKeySet.has(dedupKey)) return;
    modelKeySet.add(dedupKey);
    models.push({
      id: idOverride || `mod_${slugify(mfgId)}_${slugify(clean)}`,
      manufacturer_id: mfgId,
      name: clean,
      slug: slugify(clean),
    });
  };

  for (const mod of DEFAULT_MODELS) {
    addModel(mod.manufacturer_id, mod.name, mod.id);
  }

  for (const entry of EXTRA_POPULAR_MODELS) {
    const mfg = addManufacturer(entry.make);
    for (const modelName of entry.models) {
      addModel(mfg.id, modelName);
    }
  }

  const initialModels = initialData.models as Record<string, string[]>;
  for (const [rawMakeKey, rawList] of Object.entries(initialModels)) {
    const canonicalMake = MAKE_CANONICAL_MAP[rawMakeKey] || rawMakeKey.replace(/_/g, " ");
    const mfg = addManufacturer(canonicalMake);
    for (const rawModel of rawList) {
      const cleaned = cleanInitialDataModelName(rawModel, rawMakeKey, canonicalMake);
      if (cleaned) {
        addModel(mfg.id, cleaned);
      }
    }
  }

  // 4. Merge parts (default + initialData.parts + extra canonical parts)
  const parts: PartRecord[] = [];
  const partByLower = new Map<string, PartRecord>();

  const addPart = (partName: string, idOverride?: string): PartRecord => {
    const clean = partName.trim().toLowerCase();
    const existing = partByLower.get(clean);
    if (existing) return existing;
    const record: PartRecord = {
      id: idOverride || `prt_${slugify(clean)}`,
      name: clean,
      slug: slugify(clean),
    };
    partByLower.set(clean, record);
    parts.push(record);
    return record;
  };

  for (const p of DEFAULT_PARTS) {
    addPart(p.name, p.id);
  }

  for (const extra of EXTRA_PART_SYNONYMS) {
    addPart(extra.canonical);
  }

  for (const rawPart of initialData.parts) {
    const cleaned = rawPart
      .replace(/\([^)]*\)/g, " ")
      .replace(/,.*$/, "")
      .replace(/\s+/g, " ")
      .trim();
    if (cleaned && cleaned.length >= 3 && cleaned.split(" ").length <= 4) {
      addPart(cleaned);
    }
  }

  // 5. Merge synonyms
  const synonyms: PartSynonymRecord[] = [...DEFAULT_PART_SYNONYMS];
  const synDedup = new Set(synonyms.map((s) => `${s.part_id}::${s.synonym.toLowerCase()}`));

  let synIdx = 1;
  for (const entry of EXTRA_PART_SYNONYMS) {
    const part = addPart(entry.canonical);
    for (const syn of entry.synonyms) {
      const lowerSyn = syn.trim().toLowerCase();
      const key = `${part.id}::${lowerSyn}`;
      if (!synDedup.has(key)) {
        synDedup.add(key);
        synonyms.push({
          id: `syn_exp_${synIdx++}`,
          part_id: part.id,
          synonym: lowerSyn,
        });
      }
    }
  }

  cachedBundle = { manufacturers, models, parts, synonyms };
  return cachedBundle;
}
