import React from "react";
import { ChatMessage } from "@/lib/chatbot/types";
import { Wrench, CheckCircle2, RotateCcw, ShieldCheck } from "lucide-react";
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
    const hasVehicleAndPart = Boolean(
      message.context?.vehicle?.year &&
        (message.context?.vehicle?.manufacturer || message.context?.vehicle?.make) &&
        message.context?.vehicle?.model &&
        message.context?.part
    );
    const isCompletedStage = message.context?.conversation_stage === "complete";
    const isAskingContact =
      message.category === "ASK_NAME" ||
      message.category === "ASK_PHONE" ||
      message.category === "ASK_ZIP" ||
      Boolean(
        message.category?.startsWith("FAQ_") &&
          hasVehicleAndPart &&
          !isCompletedStage
      );

    const needsName = !message.context?.customer?.name;

    const showContactWidget =
      !isUser &&
      isLatestBotMessage &&
      isAskingContact &&
      Boolean(onSendMessage);

    const showSummaryCard = !isUser && isLatestBotMessage && isRequestComplete;

    const showQuickReplies =
      !isUser &&
      isLatestBotMessage &&
      !isLoading &&
      !showContactWidget &&
      !showSummaryCard &&
      Boolean(onSendMessage) &&
      Array.isArray(message.quickReplies) &&
      message.quickReplies.length > 0;

    const getReviewSummary = (): string => {
      const ctx = message.context || {};
      const vehicle = ctx.vehicle || {};
      const part = ctx.part || "";
      const customer = ctx.customer || {};
      const vin = typeof ctx.details?.vin === "string" ? ctx.details.vin : "";
      const vehicleLabel = [
        vehicle.year ? String(vehicle.year) : "",
        vehicle.manufacturer || vehicle.make || "",
        vehicle.model || "",
      ]
        .filter(Boolean)
        .join(" ");

      const lines = [
        `Vehicle: ${vehicleLabel || "Not provided"}`,
        `Part needed: ${part || "Not provided"}`,
      ];
      if (vin) lines.push(`VIN: ${vin}`);
      lines.push(`Name: ${customer.name || "Not provided"}`);
      if (customer.email) lines.push(`Email: ${customer.email}`);
      lines.push(`Phone: ${customer.phone || "Not provided"}`);
      lines.push(`ZIP code: ${customer.zip || "Not provided"}`);
      return lines.join("\n");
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
      <div className="space-y-2">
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
            {message.decodedVin && (
              <div className="mb-2 px-2.5 py-1.5 rounded-lg bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-200 dark:border-emerald-800 text-xs text-emerald-900 dark:text-emerald-200">
                <div className="flex items-center gap-1 font-bold">
                  <ShieldCheck className="w-3.5 h-3.5 text-emerald-600 flex-shrink-0" />
                  <span>NHTSA VIN Verified</span>
                </div>
                <div className="font-semibold mt-0.5">{message.decodedVin.label}</div>
                {message.decodedVin.specs && (
                  <div className="text-[11px] text-emerald-700 dark:text-emerald-300">
                    {message.decodedVin.specs}
                  </div>
                )}
              </div>
            )}

            <div className="whitespace-pre-wrap break-words">{message.text}</div>

            {showContactWidget && onSendMessage && (
              <ContactFormWidget
                onSubmit={onSendMessage}
                disabled={isLoading}
                initialName={message.context?.customer?.name}
                initialEmail={message.context?.customer?.email}
                requireName={needsName}
              />
            )}

            {showSummaryCard && (
              <div className="mt-3 bg-white dark:bg-slate-800 rounded-xl p-3.5 border border-emerald-200 dark:border-emerald-800 shadow-sm text-left">
                <div className="flex items-center justify-between gap-2 mb-2">
                  <div className="flex items-center gap-1.5">
                    <CheckCircle2 className="w-4 h-4 text-emerald-600 flex-shrink-0" />
                    <h3 className="text-xs font-bold text-slate-800 dark:text-slate-100">
                      Request Confirmed
                    </h3>
                  </div>
                  {message.orderId && (
                    <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded bg-emerald-50 text-emerald-700 border border-emerald-200">
                      Ref #{message.orderId}
                    </span>
                  )}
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

        {/* Contextual Quick-Reply Chips */}
        {showQuickReplies && onSendMessage && (
          <div className="flex flex-wrap gap-1.5 pl-9">
            {message.quickReplies!.map((chip) => (
              <button
                key={chip}
                type="button"
                onClick={() => onSendMessage(chip)}
                className="text-xs font-medium px-3 py-1.5 rounded-full bg-white dark:bg-slate-800 text-[#023047] dark:text-blue-200 border border-[#023047]/25 dark:border-slate-600 hover:bg-[#023047] hover:text-white dark:hover:bg-blue-600 transition-colors shadow-xs"
              >
                {chip}
              </button>
            ))}
          </div>
        )}
      </div>
    );
  }
);
ChatMessageItem.displayName = "ChatMessageItem";
