/**
 * Optional AI fallback/enhancer for Tony chatbot.
 * Zero extra dependencies and zero cost when no API key is configured.
 * If GEMINI_API_KEY or OPENAI_API_KEY is present in environment variables,
 * handles open-ended automotive questions naturally while keeping users on track.
 */

import { ConversationContext } from "@/lib/tony_beta3/types";

const SYSTEM_PROMPT = `You are Tony, a friendly, concise auto parts specialist at USA Used Auto Parts.
Key business facts (never contradict or invent):
- Products: Certified recycled OEM used engines, transmissions, body panels, interior & mechanical parts.
- Warranty: 6-month standard replacement warranty on core mechanical assemblies (30-day return window).
- Shipping: Insured commercial & residential freight across all 50 US states (typically 3–5 business days).
- Contact: Phone (617) 318-7948, Email part@usausedautopart.com, Mon–Fri 9am–5pm & Sat 10am–2pm.
- VIN decoding: Customers can paste their 17-character VIN right in chat.
- Pricing: Never invent specific dollar prices. Explain that pricing depends on donor mileage and shipping ZIP, and ask for the next missing detail (Year, Make, Model, Part, Name, Phone, or ZIP).
Keep replies brief (2–4 sentences max), helpful, and focused on getting the customer the exact part they need.`;

function summarizeContext(context: ConversationContext): string {
  const parts: string[] = [];
  if (context.vehicle.year) parts.push(`Year: ${context.vehicle.year}`);
  if (context.vehicle.manufacturer) parts.push(`Make: ${context.vehicle.manufacturer}`);
  if (context.vehicle.model) parts.push(`Model: ${context.vehicle.model}`);
  if (context.part) parts.push(`Part: ${context.part}`);
  if (context.details?.vin) parts.push(`VIN: ${context.details.vin}`);
  if (context.customer?.name) parts.push(`Name: ${context.customer.name}`);
  return parts.length > 0 ? `Known details: ${parts.join(", ")}.` : "No vehicle details collected yet.";
}

export function isOptionalAiConfigured(): boolean {
  return Boolean(process.env.GEMINI_API_KEY || process.env.OPENAI_API_KEY);
}

export async function generateOptionalAiReply(
  userMessage: string,
  context: ConversationContext
): Promise<string | null> {
  const geminiKey = process.env.GEMINI_API_KEY;
  const openaiKey = process.env.OPENAI_API_KEY;

  if (!geminiKey && !openaiKey) return null;

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 6000);

  try {
    const contextNote = summarizeContext(context);

    if (geminiKey) {
      const model = process.env.GEMINI_CHAT_MODEL || "gemini-2.0-flash";
      const res = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${encodeURIComponent(geminiKey)}`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          signal: controller.signal,
          body: JSON.stringify({
            systemInstruction: { parts: [{ text: `${SYSTEM_PROMPT}\n${contextNote}` }] },
            contents: [{ role: "user", parts: [{ text: userMessage }] }],
            generationConfig: { maxOutputTokens: 220, temperature: 0.4 },
          }),
        }
      );

      if (res.ok) {
        const data = await res.json();
        const text = data?.candidates?.[0]?.content?.parts?.[0]?.text;
        if (typeof text === "string" && text.trim()) return text.trim();
      }
    }

    if (openaiKey) {
      const model = process.env.OPENAI_CHAT_MODEL || "gpt-4o-mini";
      const res = await fetch("https://api.openai.com/v1/chat/completions", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${openaiKey}`,
        },
        signal: controller.signal,
        body: JSON.stringify({
          model,
          max_tokens: 220,
          temperature: 0.4,
          messages: [
            { role: "system", content: `${SYSTEM_PROMPT}\n${contextNote}` },
            { role: "user", content: userMessage },
          ],
        }),
      });

      if (res.ok) {
        const data = await res.json();
        const text = data?.choices?.[0]?.message?.content;
        if (typeof text === "string" && text.trim()) return text.trim();
      }
    }

    return null;
  } catch (err) {
    console.warn("[OptionalAI] Fallback skipped:", err instanceof Error ? err.message : err);
    return null;
  } finally {
    clearTimeout(timeout);
  }
}
