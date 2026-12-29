import React from "react";
import { ChatMessage } from "@/lib/chatbot/types";
import { Wrench, CheckCircle2, RotateCcw } from "lucide-react";
import { ContactFormWidget } from "./ContactFormWidget";

interface ChatMessageItemProps {
  message: ChatMessage;
  isLatestBotMessage?: boolean;
  onSendMessage?: (text: string) => void;
  onReset?: () => void;
  isLoading?: boolean;
}

export const ChatMessageItem: React.FC<ChatMessageItemProps> = React.memo(
  ({
    message,
    isLatestBotMessage = false,
    onSendMessage,
    onReset,
    isLoading = false,
  }) => {
    const isUser = message.sender === "user";

    const isRequestComplete = message.category === "REQUEST_COMPLETE";
    const isAskingContact =
      message.category === "ASK_PHONE" || message.category === "ASK_ZIP";

    const showContactWidget =
      !isUser &&
      isLatestBotMessage &&
      isAskingContact &&
      Boolean(onSendMessage);

    const showSummaryCard = !isUser && isLatestBotMessage && isRequestComplete;

    const getReviewSummary = (): string => {
      const ctx = message.context || {};
      const vehicle = ctx.vehicle || {};
      const part = ctx.part || "";
      const customer = ctx.customer || {};
      const vehicleLabel = [
        vehicle.year ? String(vehicle.year) : "",
        vehicle.manufacturer || vehicle.make || "",
        vehicle.model || "",
      ]
        .filter(Boolean)
        .join(" ");

      return [
        `Vehicle: ${vehicleLabel || "Not provided"}`,
        `Part needed: ${part || "Not provided"}`,
        `Name: ${customer.name || "Not provided"}`,
        `Phone: ${customer.phone || "Not provided"}`,
        `ZIP code: ${customer.zip || "Not provided"}`,
      ].join("\n");
    };

    const timestamp = new Intl.DateTimeFormat("en-US", {
      hour: "numeric",
      minute: "numeric",
    }).format(new Date(message.timestamp));

    const msgClass = isUser
      ? "bg-[#023047] text-white rounded-br-xs font-normal"
      : "bg-slate-100 dark:bg-slate-800 text-slate-900 dark:text-slate-100 rounded-bl-xs border border-slate-200/70 dark:border-slate-700/60";

    const timestampClass = isUser
      ? "text-blue-200/80 text-right"
      : "text-slate-400 text-left";

    return (
      <div
        className={`flex w-full ${isUser ? "justify-end" : "justify-start"} items-end gap-2`}
      >
        {!isUser && (
          <div
            className="w-7 h-7 rounded-full bg-[#023047] text-white flex items-center justify-center flex-shrink-0 text-xs shadow-sm mb-1"
            aria-hidden="true"
          >
            <Wrench className="w-3.5 h-3.5 text-blue-300" />
          </div>
        )}

        <div
          className={`max-w-[85%] px-3.5 py-2.5 rounded-2xl text-sm leading-relaxed shadow-sm transition-all ${msgClass}`}
        >
          <div className="whitespace-pre-wrap break-words">{message.text}</div>

          {showContactWidget && onSendMessage && (
            <ContactFormWidget
              onSubmit={onSendMessage}
              disabled={isLoading}
            />
          )}

          {showSummaryCard && (
            <div className="mt-3 bg-white dark:bg-slate-800 rounded-xl p-3.5 border border-emerald-200 dark:border-emerald-800 shadow-sm text-left">
              <div className="flex items-center gap-1.5 mb-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-600 flex-shrink-0" />
                <h3 className="text-xs font-bold text-slate-800 dark:text-slate-100">
                  Request Confirmed
                </h3>
              </div>
              <p className="text-xs text-slate-600 dark:text-slate-300 whitespace-pre-wrap leading-relaxed mb-3">
                {getReviewSummary()}
              </p>
              {onReset && (
                <button
                  type="button"
                  onClick={onReset}
                  disabled={isLoading}
                  className="w-full inline-flex items-center justify-center gap-1.5 bg-[#023047] hover:bg-[#034262] text-white text-xs font-bold py-2 px-3 rounded-lg shadow transition-all active:scale-[0.98] disabled:opacity-50"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  Search Another Part
                </button>
              )}
            </div>
          )}

          <div className={`text-[10px] mt-1 ${timestampClass}`}>
            {timestamp}
          </div>
        </div>
      </div>
    );
  }
);
ChatMessageItem.displayName = "ChatMessageItem";
