/**
 * Deterministic detection of customer contact fields (name, phone, ZIP) for Tony Beta 3.
 * Values returned here are already validated/normalized; anything invalid is returned as null.
 * Only extracts contact info during the explicit contact collection stage.
 */

import { detectEntities, STOP_WORDS } from "./detector";
import { isAnyValidPostal, isE164, parseContactMessage } from "./contact_rules";
import { CustomerContext, ConversationStage } from "./types";

// Strict standalone phone patterns (checked FIRST so adjacent ZIP codes like
// "6656566589 19602" aren't greedily merged into a single 15-digit candidate).
const PHONE_STRICT_RE = /(?<!\d)(?:\+\d{1,3}[\s.-]*)?(?:\(\d{3}\)[\s.-]*\d{3}[\s.-]*\d{4}|\d{3}[\s.-]\d{3}[\s.-]\d{4}|\d{10,11})(?!\d)/g;

// Broader fallback candidate regex for international/spaced formats
const PHONE_CANDIDATE_RE = /(?<!\w|\+)(?:\+\d{1,3}[\s.-]*)?(?:\(?\d{1,5}\)?[\s.-]*)?\d{2,5}[\s.-]*\d{3,5}[\s.-]*\d{3,5}(?:[\s.-]*\d{1,5})?(?!\w|\d)/g;
const ZIP_RE = /(?<!\d)(\d{5}(?:-\d{4})?|\d{6})(?!\d)/;
const FREE_TEXT_EMAIL_RE = /\b([A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,})\b/i;
const EXPLICIT_NAME_RE = /\b(?:my name is|my name's|name is|i am|i'm|im|this is|call me)\s+([a-z][a-z' -]*)/i;

// Words that can never be (part of) a customer name.
const NOT_NAME = new Set([
  "yes", "yeah", "yep", "sure", "nope", "nah", "not", "dont", "don't", "idk", "know", "skip", "pass", "none",
  "later", "rather", "looking", "searching", "trying", "interested", "calling", "here", "fine", "good",
  "great", "cool", "phone", "number", "zip", "code", "zipcode", "name", "cell", "mobile", "call", "text",
  "but", "so", "at", "be", "am", "are", "was", "will", "would", "from", "this", "there", "if", "by",
]);

/**
 * Validates a stored phone: exactly 10 or 11 digits (free-text path) or an E.164 number
 * already validated against its country by the contact form (+<code><national>).
 */
export function isValidPhone(v: unknown): v is string {
  if (typeof v !== "string" || !v.trim()) return false;
  const clean = v.trim();
  return /^\d{10,11}$/.test(clean) || isE164(clean);
}

/** 6 digits (free-text path) or any supported country's postal format from the contact form. */
export function isValidZip(v: unknown): v is string {
  return typeof v === "string" && (/^\d{6}$/.test(v.trim()) || isAnyValidPostal(v));
}

export function isValidName(v: unknown): v is string {
  return typeof v === "string" && v.replace(/[^a-z]/gi, "").length >= 2;
}

export function isCustomerComplete(c: CustomerContext | null | undefined): boolean {
  return Boolean(c && isValidName(c.name) && isValidPhone(c.phone) && isValidZip(c.zip));
}

/** Keep leading name-like words, stop at the first word that can't be part of a name. */
function cleanName(candidate: string): string | null {
  const words: string[] = [];
  for (const w of candidate.trim().split(/\s+/)) {
    const lw = w.toLowerCase();
    if (!/^[a-z][a-z'-]*$/i.test(w) || STOP_WORDS.has(lw) || NOT_NAME.has(lw) || words.length === 3) break;
    words.push(w.charAt(0).toUpperCase() + w.slice(1).toLowerCase());
  }
  const name = words.join(" ");
  if (!isValidName(name)) return null;
  // A vehicle/part answer is not a name (e.g. "Silverado").
  const { entities } = detectEntities(name);
  if (entities.manufacturer || entities.model || entities.part) return null;
  return name;
}

/**
 * Extracts and normalizes phone number candidates from text.
 * The national phone number must contain EXACTLY 10 or 11 digits.
 * Country code prefixes (e.g. +91, +1, +44) are separated and not counted toward the 10/11-digit requirement.
 * Returns normalized 10 or 11-digit national number string (e.g. "9011657373", "16175551234").
 */
export function extractAndNormalizePhone(text: string): { raw: string; normalized: string } | null {
  if (!text) return null;
  // Combine strict matches first so "6656566589 19602" isolates the 10-digit phone cleanly
  const strictMatches = [...text.matchAll(PHONE_STRICT_RE)];
  const looseMatches = [...text.matchAll(PHONE_CANDIDATE_RE)];
  const matches = [...strictMatches, ...looseMatches];
  let bestMatch: { raw: string; normalized: string } | null = null;

  for (const m of matches) {
    const rawMatch = m[0].trim();
    if (!rawMatch) continue;

    let nationalDigits = "";

    if (rawMatch.startsWith("+")) {
      // Explicit separator after country code (e.g., "+91 9011657373", "+1-617-555-1234", "+44 20 7946 0991")
      const separatedMatch = rawMatch.match(/^\+(\d{1,3})[\s.-]+(.*)$/);
      if (separatedMatch) {
        nationalDigits = separatedMatch[2].replace(/\D/g, "");
      } else {
        // No separator after + (e.g., "+919011657373", "+16175551234", "+971501234567")
        const allDigits = rawMatch.slice(1).replace(/\D/g, "");
        if (allDigits.length === 11) {
          // 1-digit country code (+1 + 10 digits) -> 10 digits, or 11-digit national
          nationalDigits = allDigits.startsWith("1") ? allDigits.slice(1) : allDigits;
        } else if (allDigits.length === 12) {
          // 2-digit country code (+91, +44 + 10 digits) -> 10 digits
          nationalDigits = allDigits.slice(2);
        } else if (allDigits.length === 13) {
          // 3-digit country code (+971 + 10 digits) or 2-digit (+91 + 11 digits)
          nationalDigits = allDigits.slice(2).length === 11 ? allDigits.slice(2) : allDigits.slice(3);
        } else if (allDigits.length === 10) {
          nationalDigits = allDigits;
        } else {
          continue;
        }
      }
    } else {
      // Bare number without '+' prefix (e.g. "9011657373", "16175551234", "90116573730")
      // If it starts with "1" and is 11 digits, treat as US number with country code
      const digits = rawMatch.replace(/\D/g, "");
      if (digits.length === 11 && digits.startsWith("1")) {
        nationalDigits = digits;
      } else {
        nationalDigits = digits;
      }
    }

    if (nationalDigits.length === 10 || nationalDigits.length === 11) {
      const candidate = { raw: rawMatch, normalized: nationalDigits };
      // Prefer longer matches (e.g., 11-digit over 10-digit for same prefix)
      if (!bestMatch || candidate.normalized.length > bestMatch.normalized.length) {
        bestMatch = candidate;
      }
    }
  }
  return bestMatch;
}

export interface CustomerDetection {
  customer: CustomerContext;
  /** Message with detected contact info removed, safe to feed into vehicle/part detection. */
  remaining: string;
}

/**
 * @param conversationStage The current conversation stage. Contact info is only extracted during "contact" stage.
 * @param askingForName true when Tony's pending question is the customer name, so a bare
 *   reply like "John" is accepted.
 */
export function detectCustomer(
  message: string,
  conversationStage: ConversationStage = "vehicle",
  askingForName = false
): CustomerDetection {
  let remaining = message;
  const customer: CustomerContext = { name: null, phone: null, email: null, zip: null };

  // Contact-form submission: already country-validated, carries nothing else.
  const form = parseContactMessage(message);
  if (form) return { customer: { ...customer, ...form }, remaining: "" };

  // Extract email address if present anywhere in the message
  const emailMatch = remaining.match(FREE_TEXT_EMAIL_RE);
  if (emailMatch) {
    customer.email = emailMatch[1].trim().toLowerCase();
    remaining = remaining.replace(emailMatch[0], " ");
  }

  // Only extract phone and ZIP during explicit contact collection stage
  const isContactStage = conversationStage === "contact";

  if (isContactStage || extractAndNormalizePhone(remaining)) {
    const phoneExtraction = extractAndNormalizePhone(remaining);
    if (phoneExtraction && isValidPhone(phoneExtraction.normalized)) {
      customer.phone = phoneExtraction.normalized;
      remaining = remaining.replace(phoneExtraction.raw, " ");
    }

    const zip = remaining.match(ZIP_RE);
    if (zip && isValidZip(zip[0])) {
      customer.zip = zip[0];
      remaining = remaining.replace(zip[0], " ");
    }
  }

  // ponytail: heuristic name extraction (explicit phrase, bare answer to the name question,
  // or the leading words before contact info). Upgrade path: NER if names get misread.
  const explicit = remaining.match(EXPLICIT_NAME_RE);
  let candidate: string | null = null;
  let source = "";
  if (explicit) {
    candidate = explicit[1];
    source = explicit[0];
  } else if (askingForName) {
    const possibleAnswer = remaining.replace(/[^a-z' -]/gi, " ");
    const detectedAnswer = detectEntities(possibleAnswer).entities;
    const isAutomotiveAnswer = Boolean(
      detectedAnswer.manufacturer ||
      detectedAnswer.model ||
      detectedAnswer.year ||
      detectedAnswer.part ||
      Object.keys(detectedAnswer.details || {}).length > 0
    );
    if (!isAutomotiveAnswer) {
      candidate = possibleAnswer;
      source = remaining;
    }
  } else if ((isContactStage || customer.phone) && (customer.phone || customer.zip)) {
    candidate = remaining.split(/[,.;:\n]/)[0];
    source = candidate;
  }
  if (candidate) {
    const name = cleanName(candidate);
    if (name) {
      customer.name = name;
      const idx = remaining.toLowerCase().indexOf(name.toLowerCase(), remaining.indexOf(source));
      if (idx >= 0) remaining = remaining.slice(0, idx) + " " + remaining.slice(idx + name.length);
    }
  }

  // Contact keywords would otherwise surface as unrecognized tokens and clear make/model in Stage 2.
  remaining = remaining.replace(/\bzip\s*code\b|\b(?:phone|number|zip|zipcode|postal|cell|mobile|name|email|mail)\b/gi, " ");

  return { customer, remaining };
}