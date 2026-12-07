import React from "react";
import { ChatMessage } from "@/lib/chatbot/types";
import { Wrench } from "lucide-react";

interface ChatMessageItemProps {
  message: ChatMessage;
  isLatestBotMessage?: boolean;
  onSendMessage?: (text: string) => void;
  isLoading?: boolean;
}

export const ChatMessageItem: React.FC<ChatMessageItemProps> = React.memo(
  ({ message, isLatestBotMessage = false, onSendMessage, isLoading = false }) => {
    const isUser = message.sender === "user";

    const isRequestComplete = message.category === "REQUEST_COMPLETE";

    const showWidget =
      !isUser &&
      isLatestBotMessage &&
      isRequestComplete &&
      Boolean(onSendMessage);

    // Build review summary data from context when request is complete
    const getReviewSummary = (): string => {
      const ctx = message.context || {};
      const vehicle = ctx.vehicle || {};
      const part = ctx.part || "";
      const customer = ctx.customer || {};
      const vehicleLabel =
        (vehicle.manufacturer ? vehicle.manufacturer + " " : "") +
        (vehicle.model ? vehicle.model : "") +
        (vehicle.year ? " " + vehicle.year : "");
      return (
        "Vehicle: " +
        vehicleLabel +
        "\nPart needed: " +
        part +
        "\nName: " +
        (customer.name || "Not provided") +
        "\nPhone: " +
        (customer.phone || "Not provided") +
        "\nZIP code: " +
        (customer.zip || "Not provided")
      );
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

          {showWidget && onSendMessage && (
            <div className="bg-white dark:bg-slate-800 rounded-xl p-4 border border-blue-200 dark:border-slate-700 shadow-sm">
              <h3 className="font-semibold text-slate-800 dark:text-slate-100 mb-3">Parts Request Summary</h3>
              <p className="text-slate-600 dark:text-slate-300 whitespace-pre-wrap">{getReviewSummary()}</p>
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  if (onSendMessage) {
                    const summary = getReviewSummary();
                    onSendMessage(summary);
                  }
                }}
                className="space-y-3"
              >
                <button
                  type="submit"
                  disabled={isLoading}
                  className="w-full bg-[#023047] hover:bg-[#034262] text-white text-xs font-bold py-2 px-3 rounded-lg shadow transition-all active:scale-[0.98] disabled:opacity-50"
                >
                  {isLoading ? "Submitting…" : "Submit Request"}
                </button>
              </form>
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