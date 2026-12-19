"use client";

import { useState } from "react";
import { useChat } from "ai/react";
import { ArrowUp, CalendarDays, MessageCircle, Sparkles } from "lucide-react";
import type { Listing } from "@/lib/schemas/lead";
import { QualificationModal } from "@/components/QualificationModal";
import { BookingConfirmation } from "@/components/BookingConfirmation";

const starterChips = ["Schedule a private tour", "Get a home valuation", "I have a compass listing I had questions about"];

export function ChatInterface({ listing, selling }: { listing?: Listing; selling: boolean }) {
  const [qualificationOpen, setQualificationOpen] = useState(false);
  const [bookingUrl, setBookingUrl] = useState("");
  const [prefill, setPrefill] = useState<Record<string, string>>({});
  const { messages, input, handleInputChange, handleSubmit, append, isLoading } = useChat({
    api: "/api/chat",
    body: { listingContextId: listing?.id },
    onError: (error) => {
        console.error("CHAT FRONTEND ERROR:", error);
    },
    onToolCall: ({ toolCall }) => {
      if (toolCall.toolName === "triggerQualificationModal") {
        const args = toolCall.args as {
          detectedIntent?: string;
          targetPropertyOrArea?: string;
          conversationSummary?: string;
        };
        setPrefill({
          intent: args.detectedIntent || (selling ? "Sell" : "Buy"),
          targetPropertyOrArea: args.targetPropertyOrArea || listing?.address || "",
          primaryQuestionSummary: args.conversationSummary || "Prospect requested a consultation."
        });
        setQualificationOpen(true);
      }
      if (toolCall.toolName === "submitLeadQualification") {
        void submitLead(toolCall.args as Record<string, unknown>).catch((error) => {
          console.error("Tool-based lead submission failed:", error);
        });
      }
    },
    initialMessages: [{
      id: "welcome",
      role: "assistant",
      content: selling
        ? "Welcome. Thinking about selling? I can help you understand the process and arrange a conversation about your home's value."
        : listing
          ? `Welcome. I can help with details about ${listing.address}, or answer broader questions about buying and selling. What would you like to know?`
          : "Welcome. I'm here to help you explore your next move. Ask about the buying or selling process, available properties, or what a first conversation might look like."
    }]
  });

  async function handleFormSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!input.trim()) return;
    handleSubmit(event);
  }

  async function submitLead(data: Record<string, unknown>) {
    console.log("SUBMIT LEAD FUNCTION CALLED", data);
    console.log("SENDING REQUEST TO /api/leads");
    const response = await fetch("/api/leads", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        ...data,
        primaryQuestionSummary: String(data.primaryQuestionSummary || "Prospect requested a consultation."),
        chatTranscriptSnippet: messages.slice(-12).map((m) => ({ role: m.role, content: m.content }))
      })
    });
    const result = await response.json();
    if (!response.ok) throw new Error(result.error || "Unable to submit your details.");
    setBookingUrl(result.bookingUrl);
    setQualificationOpen(false);
  }

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <div className="flex items-center justify-between border-b border-neutral-200 px-5 py-4">
        <div className="flex items-center gap-3">
          <div className="flex h-9 w-9 items-center justify-center rounded-full border border-neutral-300"><Sparkles size={15} /></div>
          <div>
            <p className="text-sm font-medium">Your real estate concierge</p>
            <p className="mt-0.5 text-[10px] text-neutral-500">Typically replies in moments</p>
          </div>
        </div>
        <button onClick={() => setQualificationOpen(true)} className="flex items-center gap-1.5 text-[11px] underline underline-offset-4">
          <CalendarDays size={13} /> Skip chat & book
        </button>
      </div>

      {bookingUrl ? <BookingConfirmation bookingUrl={bookingUrl} /> : <>
        <div className="chat-scroll flex-1 space-y-5 overflow-y-auto px-5 py-6" aria-live="polite">
          {messages.map((message) => (
            <div key={message.id} className={`flex ${message.role === "user" ? "justify-end" : "justify-start"}`}>
              <div className={`max-w-[88%] whitespace-pre-wrap px-4 py-3 text-[13px] leading-6 ${
                message.role === "user" ? "bg-[#171717] text-white" : "bg-[#f4f4f2] text-neutral-800"
              }`}>
                {message.content}
              </div>
            </div>
          ))}
          {isLoading && <div className="text-xs text-neutral-400">Concierge is thinking…</div>}
          {messages.length <= 1 && (
            <div className="pt-3">
              <p className="mb-3 text-[9px] uppercase tracking-[.2em] text-neutral-500">A few ways to begin</p>
              <div className="flex flex-wrap gap-2">
                {starterChips.map((chip) => <button key={chip} onClick={() => append({ role: "user", content: chip })} className="secondary-btn text-left text-[11px]">{chip}</button>)}
              </div>
            </div>
          )}
        </div>
        <form onSubmit={handleFormSubmit} className="border-t border-neutral-200 p-4">
          <div className="flex items-end gap-2 border border-neutral-300 p-2 focus-within:border-neutral-800">
            <textarea
              value={input}
              onChange={handleInputChange}
              placeholder="Ask about a property or your next move…"
              rows={2}
              className="max-h-28 min-h-[44px] flex-1 resize-none bg-transparent px-2 py-2 text-[13px] outline-none placeholder:text-neutral-400"
              onKeyDown={(event) => { if (event.key === "Enter" && !event.shiftKey) { event.preventDefault(); event.currentTarget.form?.requestSubmit(); } }}
            />
            <button type="submit" disabled={!input.trim() || isLoading} aria-label="Send message" className="mb-1 flex h-9 w-9 items-center justify-center bg-[#171717] text-white disabled:opacity-30"><ArrowUp size={17} /></button>
          </div>
          <p className="mt-2 text-center text-[9px] text-neutral-400">AI-generated information is introductory and should be confirmed with your agent.</p>
        </form>
      </>}

      {qualificationOpen && (
        <QualificationModal
          onClose={() => setQualificationOpen(false)}
          onSubmit={submitLead}
          initialValues={{
            intent: selling ? "Sell" : "Buy",
            targetPropertyOrArea: listing?.address || "",
            primaryQuestionSummary: "Prospect requested a consultation."
          }}
        />
      )}
    </div>
  );
}
