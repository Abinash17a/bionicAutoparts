"use client";

import React, { useState, useEffect, useCallback, useMemo, useRef } from "react";
import { ChatHeader } from "./ChatHeader";
import { ChatMessages } from "./ChatMessages";
import { ChatInput } from "./ChatInput";
import { ChatMessage, SessionState } from "@/lib/chatbot/types";
import {
  getOrCreateSessionId,
  getStoredMessages,
  saveStoredMessages,
  clearStoredSession,
} from "@/lib/chatbot/session";
import { sendChatMessage, resetChatSession } from "@/lib/chatbot/api";
import { BOT_CONFIG } from "@/lib/chatbot/config";
import { Check } from "lucide-react";

interface ChatbotPanelProps {
  isOpen: boolean;
  onClose: () => void;
}

export const ChatbotPanel: React.FC<ChatbotPanelProps> = ({
  isOpen,
  onClose,
}) => {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [isResetting, setIsResetting] = useState<boolean>(false);
  const [sessionId, setSessionId] = useState<string>("");
  const trackedConversionsRef = useRef<Set<string>>(new Set());

  const trackChatbotLeadConversion = useCallback(
    (orderId: string | undefined, context: SessionState | undefined) => {
      if (typeof window === "undefined") return;
      const dedupeKey = orderId || `${sessionId || "chat"}-${Date.now()}`;
      if (trackedConversionsRef.current.has(dedupeKey)) return;
      trackedConversionsRef.current.add(dedupeKey);

      const sendTo =
        process.env.NEXT_PUBLIC_GOOGLE_ADS_CHATBOT_SEND_TO || "AW-16746690398";

      const rawPhone = context?.customer?.phone
        ? String(context.customer.phone).replace(/\D/g, "")
        : "";
      const e164Phone =
        rawPhone.length === 10
          ? `+1${rawPhone}`
          : rawPhone.length === 11 && rawPhone.startsWith("1")
          ? `+${rawPhone}`
          : undefined;
      const email = context?.customer?.email
        ? String(context.customer.email).trim().toLowerCase()
        : undefined;

      const win = window as unknown as {
        gtag?: (...args: unknown[]) => void;
        dataLayer?: Record<string, unknown>[];
      };

      if (typeof win.gtag === "function") {
        // Provide Enhanced Conversions user_data if customer shared email/phone
        if (email || e164Phone) {
          const userData: Record<string, string> = {};
          if (email) userData.email = email;
          if (e164Phone) userData.phone_number = e164Phone;
          win.gtag("set", "user_data", userData);
        }

        win.gtag("event", "conversion", {
          send_to: sendTo,
          ...(orderId ? { transaction_id: orderId } : {}),
        });
      }

      if (Array.isArray(win.dataLayer)) {
        win.dataLayer.push({
          event: "tony_chatbot_lead",
          order_id: orderId || null,
        });
      }
    },
    [sessionId]
  );

  // Initialize session and messages on mount
  useEffect(() => {
    const sId = getOrCreateSessionId();
    setSessionId(sId);
    const initialMessages = getStoredMessages();
    setMessages(initialMessages);
  }, []);

  // Sync messages to storage whenever updated
  useEffect(() => {
    if (messages.length > 0) {
      saveStoredMessages(messages);
    }
  }, [messages]);

  // Handle Escape key to close dialog
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && isOpen) {
        onClose();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, onClose]);

  const latestContext = useMemo<SessionState | null>(() => {
    for (let i = messages.length - 1; i >= 0; i--) {
      if (messages[i].context) return messages[i].context || null;
    }
    return null;
  }, [messages]);

  const vehicleDone = Boolean(
    latestContext?.vehicle?.year &&
      (latestContext?.vehicle?.manufacturer || latestContext?.vehicle?.make) &&
      latestContext?.vehicle?.model
  );
  const partDone = Boolean(latestContext?.part);
  const contactDone = latestContext?.conversation_stage === "complete";
  const vehicleLabel = [
    latestContext?.vehicle?.year ? String(latestContext.vehicle.year) : "",
    latestContext?.vehicle?.manufacturer || latestContext?.vehicle?.make || "",
    latestContext?.vehicle?.model || "",
  ]
    .filter(Boolean)
    .join(" ");

  const handleSendMessage = useCallback(
    async (text: string) => {
      if (!text.trim() || isLoading) return;

      const userMessage: ChatMessage = {
        id: `user-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        sender: "user",
        text: text.trim(),
        timestamp: Date.now(),
      };

      setMessages((prev) => [...prev, userMessage]);
      setIsLoading(true);

      const currentSessionId = sessionId || getOrCreateSessionId();
      if (!sessionId) setSessionId(currentSessionId);

      const result = await sendChatMessage(text.trim(), currentSessionId);

      const botMessage: ChatMessage = {
        id: `bot-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        sender: "bot",
        text: result.reply || BOT_CONFIG.defaultErrorMessage,
        timestamp: Date.now(),
        category: result.category,
        context: result.context,
        quickReplies: result.quickReplies,
        decodedVin: result.decodedVin,
        orderId: result.orderId,
      };

      setMessages((prev) => [...prev, botMessage]);
      setIsLoading(false);

      if (result.category === "REQUEST_COMPLETE") {
        trackChatbotLeadConversion(result.orderId, result.context);
      }
    },
    [isLoading, sessionId, trackChatbotLeadConversion]
  );

  const handleReset = useCallback(async () => {
    if (isResetting) return;
    setIsResetting(true);

    if (sessionId) {
      await resetChatSession(sessionId);
    }

    const newSessionId = clearStoredSession();
    setSessionId(newSessionId);

    const freshWelcome: ChatMessage = {
      id: `welcome-${Date.now()}`,
      sender: "bot",
      text: BOT_CONFIG.welcomeMessage,
      timestamp: Date.now(),
      quickReplies: [...BOT_CONFIG.starterQuickReplies],
    };

    setMessages([freshWelcome]);
    saveStoredMessages([freshWelcome]);
    setIsResetting(false);
  }, [isResetting, sessionId]);

  if (!isOpen) return null;

  return (
    <div
      role="dialog"
      aria-modal="false"
      aria-label={`${BOT_CONFIG.name} Auto Parts Assistant`}
      className="fixed bottom-5 right-5 sm:bottom-6 sm:right-6 z-50 w-[330px] max-w-[calc(100vw-2rem)] sm:w-[400px] h-[460px] sm:h-[560px] max-h-[calc(100vh-5.5rem)] bg-white dark:bg-slate-900 rounded-2xl shadow-2xl border border-slate-200/90 dark:border-slate-800 flex flex-col overflow-hidden animate-in fade-in-50 zoom-in-95 duration-200"
    >
      <ChatHeader
        onClose={onClose}
        onReset={handleReset}
        isResetting={isResetting}
      />

      {/* Live Step Progress Bar */}
      <div
        aria-label="Quote progress"
        className="px-3 py-2 bg-slate-100/90 dark:bg-slate-800/90 border-b border-slate-200/80 dark:border-slate-700/80 flex items-center gap-1.5 text-[11px] overflow-x-auto"
      >
        <span
          className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full font-semibold whitespace-nowrap ${
            vehicleDone
              ? "bg-emerald-100 text-emerald-800 dark:bg-emerald-900/40 dark:text-emerald-300"
              : vehicleLabel
              ? "bg-blue-100 text-blue-800 dark:bg-blue-900/40 dark:text-blue-300"
              : "bg-white text-slate-500 border border-slate-200 dark:bg-slate-900 dark:border-slate-700"
          }`}
        >
          {vehicleDone && <Check className="w-3 h-3" />}
          {vehicleLabel ? vehicleLabel : "1. Vehicle"}
        </span>

        <span
          className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full font-semibold whitespace-nowrap ${
            partDone
              ? "bg-emerald-100 text-emerald-800 dark:bg-emerald-900/40 dark:text-emerald-300"
              : "bg-white text-slate-500 border border-slate-200 dark:bg-slate-900 dark:border-slate-700"
          }`}
        >
          {partDone && <Check className="w-3 h-3" />}
          {partDone ? String(latestContext?.part) : "2. Part"}
        </span>

        <span
          className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full font-semibold whitespace-nowrap ${
            contactDone
              ? "bg-emerald-100 text-emerald-800 dark:bg-emerald-900/40 dark:text-emerald-300"
              : "bg-white text-slate-500 border border-slate-200 dark:bg-slate-900 dark:border-slate-700"
          }`}
        >
          {contactDone && <Check className="w-3 h-3" />}
          {contactDone ? "Submitted" : "3. Quote"}
        </span>
      </div>

      <ChatMessages
        messages={messages}
        isLoading={isLoading}
        onSendMessage={handleSendMessage}
        onReset={handleReset}
      />
      <ChatInput onSendMessage={handleSendMessage} disabled={isLoading} />
    </div>
  );
};
