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

export function canonicalizeVehicleAliases(text: string): string {
  return text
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
  repository?: CatalogRepository | null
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

  // 3. Manufacturer detection (exact + fuzzy against Supabase catalog)
  let mfgVal: string | null = null;
  let mfgConf: number = 0.0;
  let detectedMfgId: string | null = null;
  let mfgCandidate: any = null;

  if (tokens.length > 0 && repo.indexed_manufacturers) {
    mfgCandidate = findBestCandidateInIndex(
      tokens,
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

  // 4. Model detection (exact + fuzzy against Supabase catalog)
  let modelVal: string | null = null;
  let modelConf: number = 0.0;
  let modelCandidate: any = null;

  if (tokens.length > 0) {
    if (detectedMfgId && repo.indexed_models_by_mfg_id[detectedMfgId]) {
      const mfgModelsIndexed = repo.indexed_models_by_mfg_id[detectedMfgId];
      modelCandidate = findBestCandidateInIndex(
        tokens,
        mfgModelsIndexed,
        MIN_ACCEPTABLE_CONFIDENCE,
        3
      );
    }

    // Fallback to global model search if not found within manufacturer
    if (!modelCandidate && repo.indexed_all_models) {
      modelCandidate = findBestCandidateInIndex(
        tokens,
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

  if (!mfgVal && modelVal) {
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

  // Identify unrecognized substantive tokens (even if part fallback used some)
  const unrecognizedTokens = tokens.filter((tok, i) => {
    return (
      !matchedIndices.has(i) &&
      !STOP_WORDS.has(tok.toLowerCase()) &&
      tok.length > 1 &&
      !/^\d+$/.test(tok)
    );
  });

  // Fallback: if no part was found in the catalog, use unrecognized
  // substantive tokens as the part value. This ensures that user-specified
  // parts (e.g., exotic or custom parts not in the static catalog) are still
  // captured and not lost.
  // Join consecutive unrecognized tokens to form multi-word part names
  // (e.g., "flux capacitor" rather than just "flux").
  // Only trigger when vehicle entities are present, so names like
  // "Tony Test" aren't misclassified as parts during name extraction.
  // Use HIGH_CONFIDENCE_THRESHOLD (0.90) so the confirmation engine
  // automatically accepts the user-specified part.
  if (!partVal && unrecognizedTokens.length > 0 && (mfgVal || modelVal || yearVal)) {
    partVal = unrecognizedTokens.join(" ");
    partConf = 0.9;
  }

  // VIN detection (17-character alphanumeric, standard format)
  const vinMatch = rawMessage.match(/\b([A-HJ-NPR-Z0-9]{17})\b/i);
  const vinVal = vinMatch ? vinMatch[1].toUpperCase() : null;

  // Engine detection (e.g., "5.0L", "3.5L", "V8", "V6", "2.0T", "EcoBoost")
  const engineMatch = rawMessage.match(/\b(\d+\.\d+[LT]|V[68]|EcoBoost|Turbo|Hybrid)\b/i);
  const engineVal = engineMatch ? engineMatch[1].toUpperCase() : null;

  // Drivetrain detection (4x4, AWD, FWD, RWD, 4WD)
  const drivetrainMatch = rawMessage.match(/\b(4x4|AWD|FWD|RWD|4WD)\b/i);
  const drivetrainVal = drivetrainMatch ? drivetrainMatch[1].toUpperCase() : null;

  // Trim detection (common trim levels)
  const trimMatch = rawMessage.match(/\b(XLT|Lariat|Platinum|Limited|King Ranch|Raptor|STX|XL|Sport|Premium|Base|S|SE|SEL|Titanium)\b/i);
  const trimVal = trimMatch ? trimMatch[1].toUpperCase() : null;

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
