/**
 * Main entity detection orchestrator for Tony Beta 3 (Stage 1).
 */

import { CatalogRepository, getRepository } from "./database/repository";
import { COLORS, detectDetails, POSITION_MAP, SIDE_MAP } from "./details_detector";
import { findBestCandidateInIndex } from "./matching";
import { normalizeText } from "./normalizer";
import { DetectionResult } from "./types";
import { detectYear } from "./year_detector";

export const MIN_ACCEPTABLE_CONFIDENCE = 0.75;

export const STOP_WORDS: Set<string> = new Set([
  "i", "need", "a", "an", "the", "for", "my", "me", "car", "auto", "vehicle", "cars",
  "please", "can", "you", "find", "get", "looking", "want", "have", "of", "to", "is",
  "it", "with", "and", "or", "in", "on", "some", "any", "give", "actually", "no",
  "wait", "make", "that", "sorry", "its", "change", "hello", "hi", "hey", "thanks",
  "thank", "ok", "okay", "bye", "goodbye", "do", "does", "what", "whats", "how",
  "hows", "where", "who", "why", "tell", "searching", "check", "got", "just", "like",
  "s", "re", "ve", "t", "d", "ll", "m", "side", "hand", "view", "part", "parts",
  "model", "make", "year", "type", "piece",
]);

export const NON_PART_VEHICLE_WORDS: Set<string> = new Set([
  // Common trims & packages
  "xlt", "lariat", "platinum", "limited", "raptor", "stx", "xl", "sport", "premium", "base",
  "se", "sel", "titanium", "lx", "ex", "exl", "le", "xle", "sr5", "trd", "z71", "lt", "ltz",
  "ls", "gt", "srt", "sxt", "sle", "slt", "denali", "laramie", "bighorn", "tradesman",
  "rubicon", "sahara", "laredo", "overland", "touring", "awd", "fwd", "rwd", "4wd", "4x4",
  "2wd", "4x2", "ecoboost", "hybrid", "diesel", "hemi", "duramax", "cummins", "powerstroke",
  "v6", "v8", "v10", "v12", "i4", "turbo", "supercharged", "automatic", "manual", "auto",
  "cvt", "gas", "gasoline", "electric", "ev", "phev", "sedan", "coupe", "suv", "truck",
  "pickup", "van", "minivan", "hatchback", "wagon", "convertible", "crossover", "crew",
  "extended", "regular", "quad", "cab", "4dr", "2dr", "door", "doors", "king", "ranch",
  "edition", "package", "series", "class", "plus", "pro", "max", "ultra", "classic",
  "used", "oem", "genuine", "recycled", "replacement", "new", "good", "low", "mileage",
  "miles", "price", "quote", "cost", "much", "available", "stock", "ship", "shipping",
]);

export function canonicalizeVehicleAliases(text: string): string {
  return text
    .replace(/\b(1500|2500|3500)\s+silverado\b/g, "silverado $1")
    .replace(/\b(1500|2500|3500)\s+sierra\b/g, "sierra $1")
    .replace(/\b(1500|2500|3500)\s+ram\b/g, "ram $1")
    .replace(/\bf(?:\s|-)?150\b/g, "f-150")
    .replace(/\bf(?:\s|-)?250\b/g, "f-250")
    .replace(/\bf(?:\s|-)?350\b/g, "f-350")
    .replace(/\bf(?:\s|-)?450\b/g, "f-450")
    .replace(/\bcr(?:\s|-)?v\b/g, "cr-v")
    .replace(/\bhr(?:\s|-)?v\b/g, "hr-v")
    .replace(/\brav(?:\s|-)?4\b/g, "rav4")
    .replace(/\bcx(?:\s|-)?(3|5|7|9|30|50|90)\b/g, "cx-$1")
    .replace(/\b4\s+runner\b/g, "4runner");
}

/**
 * Validates a VIN format (17 alphanumeric characters, excluding I, O, Q).
 */
export function isValidVin(vin: string | null | undefined): boolean {
  if (!vin || typeof vin !== 'string') return false;
  return /^[A-HJ-NPR-Z0-9]{17}$/.test(vin.toUpperCase());
}

export function detectEntities(
  message: string | null | undefined,
  repository?: CatalogRepository | null,
  knownManufacturer?: string | null
): DetectionResult {
  const rawMessage = message == null ? "" : String(message);
  const normalized = normalizeText(rawMessage);
  const matchingText = canonicalizeVehicleAliases(normalized);
  const tokens = matchingText ? matchingText.split(" ") : [];

  const repo = repository || getRepository();
  const matchedIndices: Set<number> = new Set();

  // 1. Year detection (deterministic)
  const yearResult = detectYear(normalized);
  const yearVal = yearResult.value;
  const yearConf = yearResult.confidence;
  if (yearVal !== null) {
    tokens.forEach((tok, idx) => {
      if (/^\d{4}$/.test(tok) && parseInt(tok, 10) === yearVal) {
        matchedIndices.add(idx);
      }
    });
  }

  // 2. Details detection (side, position, color)
  const detailsResult = detectDetails(normalized);
  const detailsVal = detailsResult.value;
  const detailsConf = detailsResult.confidence;
  if (Object.keys(detailsVal).length > 0) {
    tokens.forEach((tok, idx) => {
      const isSide = Object.keys(SIDE_MAP).some((phrase) => phrase.split(" ").includes(tok));
      const isPos = Object.keys(POSITION_MAP).some((phrase) => phrase.split(" ").includes(tok));
      const isColor = COLORS.has(tok);
      if (isSide || isPos || isColor) {
        matchedIndices.add(idx);
      }
    });
  }

  // 3. Manufacturer detection (exact + fuzzy against catalog)
  // Guard: never let a fuzzy manufacturer match (e.g. "bumper" -> "Hummer" or "rotor" -> "Rover")
  // steal a token that is an exact match for an automotive part.
  let mfgVal: string | null = null;
  let mfgConf: number = 0.0;
  let detectedMfgId: string | null = null;
  let mfgCandidate: any = null;

  const isExactPartToken = (tok: string): boolean => {
    const low = tok.toLowerCase();
    return Boolean(repo.indexed_parts && repo.indexed_parts.exact_map[low]);
  };

  if (tokens.length > 0 && repo.indexed_manufacturers) {
    // Filter out tokens that are exact part names (unless they are also exact manufacturer names)
    const tokensForMfg = tokens.map((tok) => {
      const low = tok.toLowerCase();
      if (isExactPartToken(low) && !repo.indexed_manufacturers!.exact_map[low]) {
        return "";
      }
      return tok;
    });

    mfgCandidate = findBestCandidateInIndex(
      tokensForMfg,
      repo.indexed_manufacturers,
      MIN_ACCEPTABLE_CONFIDENCE,
      2
    );
    if (mfgCandidate) {
      mfgVal = mfgCandidate.canonical_name;
      mfgConf = mfgCandidate.score;
      detectedMfgId = mfgCandidate.entity ? mfgCandidate.entity.id : null;
      for (let i = mfgCandidate.span[0]; i < mfgCandidate.span[1]; i++) {
        matchedIndices.add(i);
      }
    }
  }

  // 4. Model detection (exact + fuzzy against catalog)
  let modelVal: string | null = null;
  let modelConf: number = 0.0;
  let modelCandidate: any = null;

  if (tokens.length > 0) {
    // Mask out tokens already matched as manufacturer OR that are exact part names
    // (unless the token is an exact model name for the detected manufacturer)
    const tokensForModel = tokens.map((tok, idx) => {
      if (matchedIndices.has(idx)) return "";
      const low = tok.toLowerCase();
      if (isExactPartToken(low)) {
        const exactModelInMfg =
          detectedMfgId &&
          repo.indexed_models_by_mfg_id[detectedMfgId]?.exact_map[low];
        if (!exactModelInMfg) return "";
      }
      return tok;
    });

    // Prefer detected manufacturer in current message; otherwise scope model search
    // to the already-confirmed manufacturer from conversation context first so e.g.
    // "1500" under Chevrolet never overwrites make to Ram.
    const effectiveMfgId =
      detectedMfgId ||
      (knownManufacturer ? repo.findManufacturerByName(knownManufacturer)?.id || null : null);

    if (effectiveMfgId && repo.indexed_models_by_mfg_id[effectiveMfgId]) {
      const mfgModelsIndexed = repo.indexed_models_by_mfg_id[effectiveMfgId];
      modelCandidate = findBestCandidateInIndex(
        tokensForModel,
        mfgModelsIndexed,
        MIN_ACCEPTABLE_CONFIDENCE,
        3
      );
    }

    // Fallback to global model search if not found within manufacturer
    if (!modelCandidate && repo.indexed_all_models) {
      modelCandidate = findBestCandidateInIndex(
        tokensForModel,
        repo.indexed_all_models,
        MIN_ACCEPTABLE_CONFIDENCE,
        3
      );
    }

    if (modelCandidate) {
      modelVal = modelCandidate.canonical_name;
      modelConf = modelCandidate.score;
      for (let i = modelCandidate.span[0]; i < modelCandidate.span[1]; i++) {
        matchedIndices.add(i);
      }
    }
  }

  // Only infer manufacturer from model when no manufacturer was already known
  // and the model isn't a bare numeric trim/series like "1500" or "2500".
  if (!mfgVal && !knownManufacturer && modelVal && !/^\d{3,4}$/.test(modelVal.trim())) {
    const inferredManufacturer = repo.findUniqueManufacturerForModel(modelVal);
    if (inferredManufacturer) {
      mfgVal = inferredManufacturer;
      mfgConf = 1.0;
    }
  }

  // 5. Part detection (exact + fuzzy against parts + part_synonyms)
  let partVal: string | null = null;
  let partConf: number = 0.0;

  if (tokens.length > 0 && repo.indexed_parts) {
    const partCandidate = findBestCandidateInIndex(
      tokens,
      repo.indexed_parts,
      MIN_ACCEPTABLE_CONFIDENCE,
      3
    );
    if (partCandidate) {
      partVal = partCandidate.canonical_name;
      partConf = partCandidate.score;
      for (let i = partCandidate.span[0]; i < partCandidate.span[1]; i++) {
        matchedIndices.add(i);
      }
    }
  }

  // VIN, engine, drivetrain, and trim detection BEFORE computing unrecognizedTokens
  // so vehicle descriptors never leak into part fallback.
  const vinMatch = rawMessage.match(/\b([A-HJ-NPR-Z0-9]{17})\b/i);
  const vinVal = vinMatch ? vinMatch[1].toUpperCase() : null;

  const engineMatch = rawMessage.match(/\b(\d+\.\d+\s*[LT]?|V[68]|V10|V12|I4|EcoBoost|Turbo|Hybrid|Hemi|Diesel)\b/i);
  const engineVal = engineMatch ? engineMatch[1].replace(/\s+/g, "").toUpperCase() : null;

  const drivetrainMatch = rawMessage.match(/\b(4x4|AWD|FWD|RWD|4WD|2WD)\b/i);
  const drivetrainVal = drivetrainMatch ? drivetrainMatch[1].toUpperCase() : null;

  const trimMatch = rawMessage.match(
    /\b(XLT|Lariat|Platinum|Limited|King Ranch|Raptor|STX|XL|Sport|Premium|Base|SE|SEL|Titanium|EX-L|EX|LX|XLE|LE|SR5|TRD|Z71|LTZ|LT|LS|GT|SRT|SXT|SLE|SLT|Denali|Laramie|Rubicon|Sahara|Laredo|Overland|Touring)\b/i
  );
  const trimVal = trimMatch ? trimMatch[1].toUpperCase() : null;

  // Mark matched VIN/engine/drivetrain/trim tokens so they aren't misclassified as parts
  tokens.forEach((tok, idx) => {
    const low = tok.toLowerCase();
    if (
      NON_PART_VEHICLE_WORDS.has(low) ||
      /^\d+\.\d+[lt]?$/i.test(low) ||
      (vinVal && low === vinVal.toLowerCase())
    ) {
      matchedIndices.add(idx);
    }
  });

  // Identify unrecognized substantive tokens
  const unrecognizedTokens = tokens.filter((tok, i) => {
    return (
      !matchedIndices.has(i) &&
      !STOP_WORDS.has(tok.toLowerCase()) &&
      !NON_PART_VEHICLE_WORDS.has(tok.toLowerCase()) &&
      tok.length > 1 &&
      !/^\d+$/.test(tok)
    );
  });

  // Fallback for unlisted custom parts: ONLY trigger when BOTH manufacturer AND model
  // are already identified — otherwise unrecognized tokens are usually an unlisted model
  // name (e.g. "FX35", "PT Cruiser") and must NEVER be misclassified as a part.
  if (!partVal && unrecognizedTokens.length > 0 && mfgVal && modelVal) {
    partVal = unrecognizedTokens.join(" ");
    partConf = 0.9;
  }

  return {
    original_text: rawMessage,
    normalized_text: normalized,
    entities: {
      manufacturer: mfgVal,
      model: modelVal,
      year: yearVal,
      part: partVal,
      vin: vinVal,
      engine: engineVal,
      drivetrain: drivetrainVal,
      trim: trimVal,
      details: detailsVal,
      unrecognized_tokens: unrecognizedTokens,
    },
    confidence: {
      manufacturer: mfgConf,
      model: modelConf,
      year: yearConf,
      part: partConf,
      details: detailsConf,
    },
  };
}
