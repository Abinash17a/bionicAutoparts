/**
 * Configuration constants for the USA Used Auto Parts Assistant (Tony).
 * Centralized settings ensure easy branding updates and synchronization with backend constraints.
 */

export const BOT_CONFIG = {
  name: "Tony",
  subtitle: "OEM Auto Parts Specialist",
  welcomeMessage:
    "Hi! I'm Tony. Tell me your vehicle's year, make, model, and the part you need — or paste your 17-character VIN and I'll decode it automatically!",
  starterQuickReplies: [
    "Find a Used Engine",
    "Find a Transmission",
    "I have a VIN to decode",
    "Warranty & Shipping Info",
  ] as string[],
  maxMessageLength: 4000,
  apiUrl: process.env.NEXT_PUBLIC_BOT_API_URL || "/api/chat",
  requestTimeoutMs: 30000,
  defaultErrorMessage:
    "Sorry, I'm having trouble connecting right now. Please try again in a moment, or call us at (617) 318-7948.",
} as const;
