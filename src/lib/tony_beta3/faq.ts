/**
 * Deterministic FAQ & natural automotive Q&A handler for Tony.
 * Answers customer questions about warranty, shipping, returns, VIN decoding,
 * pricing, and contact info without dropping their in-progress vehicle/part context.
 */

import { ConversationContext } from "./types";
import { parseContactMessage } from "./contact_rules";

export interface FaqMatch {
  category: string;
  reply: string;
  quickReplies: string[];
}

function buildContinuePrompt(context: ConversationContext): string {
  const veh = context.vehicle;
  const parts: string[] = [];
  if (veh.year) parts.push(String(veh.year));
  if (veh.manufacturer) parts.push(veh.manufacturer);
  if (veh.model) parts.push(veh.model);
  const vehLabel = parts.join(" ").trim();

  if (vehLabel && context.part) {
    if (!context.customer?.name || !context.customer?.phone || !context.customer?.zip) {
      return `\n\nWhenever you're ready, enter your contact details below so we can send your ${vehLabel} ${context.part} quote!`;
    }
    return "";
  }
  if (vehLabel) {
    return `\n\nStill looking for a part for your ${vehLabel}? Let me know which part you need!`;
  }
  return `\n\nTell me your vehicle's year, make, model, and the part you need (or paste your 17-character VIN) and I'll get you a quote!`;
}

export function matchFaqIntent(
  rawMessage: string,
  context: ConversationContext
): FaqMatch | null {
  const msg = (rawMessage || "").trim().toLowerCase();
  if (!msg) return null;

  // Don't hijack contact form submissions, emails, phone numbers, or 17-char VINs
  if (parseContactMessage(rawMessage)) return null;
  if (/\b[a-hj-npr-z0-9]{17}\b/i.test(rawMessage)) return null;
  if (/\b[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}\b/i.test(rawMessage)) return null;
  if (/\d{10,}/.test(rawMessage.replace(/[\s().-]/g, ""))) return null;

  const nudge = buildContinuePrompt(context);

  // Starter chip: "I have a VIN to decode" / asking how to use VIN
  if (
    /\b(decode\s+(?:my\s+)?vin|have\s+a\s+vin|use\s+(?:my\s+)?vin|check\s+(?:by|with|my)\s+vin|where\s+is\s+(?:my\s+)?vin)\b/i.test(msg)
  ) {
    return {
      category: "FAQ_VIN",
      reply:
        "Paste your 17-character VIN right here and I'll automatically decode your vehicle's year, make, model, and engine specs using the official NHTSA database.\n\nTip: You can find your VIN on the lower-left corner of your windshield, inside the driver-side door jamb, or on your registration card.",
      quickReplies: ["Find a Used Engine", "Find a Transmission", "Warranty & Shipping Info"],
    };
  }

  // Starter chip / combined Warranty & Shipping
  if (/\bwarranty\b/.test(msg) && /\b(ship|shipping|deliver|delivery|freight)\b/.test(msg)) {
    return {
      category: "FAQ_WARRANTY_SHIPPING",
      reply:
        "Here's what's included with every order:\n• Warranty: Standard 6-month replacement warranty on recycled OEM engines, transmissions, and mechanical assemblies (30-day return window).\n• Shipping: Insured commercial & residential freight across all 50 US states, typically arriving in 3–5 business days." +
        nudge,
      quickReplies: ["Find a Used Engine", "Find a Transmission", "I have a VIN to decode"],
    };
  }

  // Warranty questions
  if (/\b(warranty|warranties|guarantee|guaranteed|covered)\b/.test(msg)) {
    return {
      category: "FAQ_WARRANTY",
      reply:
        "Every recycled OEM engine, transmission, and mechanical part comes with our standard 6-month replacement warranty covering the core assembly (block, heads, and internal lubricated components). Attached accessories like sensors, belts, hoses, and wiring harnesses aren't covered under the core warranty." +
        nudge,
      quickReplies: ["Shipping & Delivery Info", "Return Policy", "Find a Used Engine"],
    };
  }

  // Shipping & delivery questions
  if (/\b(shipping|ship|delivery|deliver|freight|how\s+long|how\s+fast|states|nationwide|liftgate|residential|commercial)\b/.test(msg)) {
    return {
      category: "FAQ_SHIPPING",
      reply:
        "We ship nationwide across all 50 US states via insured commercial and residential freight (liftgate delivery available). Most in-stock orders dispatch within 1–2 business days and arrive in 3–5 business days." +
        nudge,
      quickReplies: ["Warranty Info", "Return Policy", "Find a Used Engine"],
    };
  }

  // Return / Refund policy
  if (/\b(return|returns|refund|refunds|exchange|money\s*back|rma|cancel)\b/.test(msg)) {
    return {
      category: "FAQ_RETURNS",
      reply:
        "We offer a 30-day return window on unused, unmodified parts. Please inspect freight shipments upon delivery and call (617) 318-7948 or email part@usausedautopart.com for a Return Authorization (RA) number before sending anything back." +
        nudge,
      quickReplies: ["Warranty Info", "Shipping Info", "Find a Used Engine"],
    };
  }

  // Contact / phone / hours / human agent
  if (
    /\b(phone\s*number|call\s+you|speak\s+to|talk\s+to\s+(?:a\s+)?(?:human|person|agent|someone|rep)|customer\s+service|support\s+number|hours|open|email|location|address|contact\s+info)\b/.test(
      msg
    )
  ) {
    return {
      category: "FAQ_CONTACT",
      reply:
        "You can reach our auto parts specialists directly:\n• Phone: (617) 318-7948\n• Email: part@usausedautopart.com\n• Address: 86 E Howard St, Quincy, MA 02169\n• Hours: Mon–Fri 9:00 AM – 5:00 PM, Sat 10:00 AM – 2:00 PM ET" +
        nudge,
      quickReplies: ["Find a Used Engine", "Find a Transmission", "Warranty & Shipping Info"],
    };
  }

  // Trust / legitimacy / payment safety questions
  if (
    /\b(legit|legitimate|scam|trustworthy|safe\s+to\s+buy|payment\s+methods?|how\s+do\s+i\s+pay|zelle|cashapp|wire\s+transfer|credit\s+cards?)\b/.test(
      msg
    )
  ) {
    return {
      category: "FAQ_TRUST_PAYMENT",
      reply:
        "USA Used Auto Parts (usausedautopart.com) operates from 86 E Howard St, Quincy, MA 02169 — call us anytime at (617) 318-7948. Every order includes:\n• Safe Card Payment Only: Major credit/debit cards with a written invoice (we never ask for Zelle, CashApp, wire transfers, or gift cards)\n• Fitment Check: 17-digit VIN & Hollander Interchange verification before shipping\n• Protection: 6-month core warranty & 30-day RA return policy (details at /buyer-protection)" +
        nudge,
      quickReplies: ["Warranty & Shipping Info", "Find a Used Engine", "Find a Transmission"],
    };
  }

  // Pricing / cost / quote inquiry without specific vehicle in the message
  if (
    /\b(how\s+much|price|pricing|cost|quote|cheap|afford)\b/.test(msg) &&
    !/\b(19\d{2}|20\d{2})\b/.test(msg) &&
    !context.vehicle.manufacturer &&
    !context.vehicle.model &&
    msg.split(/\s+/).length <= 8
  ) {
    return {
      category: "FAQ_PRICING",
      reply:
        "Pricing depends on your exact vehicle year, make, model, donor mileage, and delivery ZIP code. Share your vehicle details (or paste your 17-character VIN) and the part you need, and I'll get a fast, accurate quote from our team!",
      quickReplies: ["Find a Used Engine", "Find a Transmission", "I have a VIN to decode"],
    };
  }

  // Capability / help question
  if (/\b(what\s+can\s+you\s+do|who\s+are\s+you|help\s+me|how\s+does\s+this\s+work)\b/.test(msg)) {
    return {
      category: "FAQ_HELP",
      reply:
        "I'm Tony, the USA Used Auto Parts assistant! I can:\n• Find quotes for any recycled OEM engine, transmission, body, or interior part\n• Auto-decode your 17-character VIN via NHTSA\n• Answer warranty, shipping, and return questions\n\nJust tell me your year, make, model, and part — or paste your VIN to get started!",
      quickReplies: ["Find a Used Engine", "Find a Transmission", "I have a VIN to decode", "Warranty & Shipping Info"],
    };
  }

  return null;
}
