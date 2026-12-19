
"use client";

import { useRef, useState } from "react";
import { useChat } from "@ai-sdk/react";
import {
  DefaultChatTransport,
  lastAssistantMessageIsCompleteWithToolCalls,
  type UIMessage,
} from "ai";
import type { FormEvent, KeyboardEvent } from "react";

import {
  ArrowUp,
  ArrowUpRight,
  CalendarDays,
  Sparkles,
  X,
} from "lucide-react";

import type { Listing } from "@/lib/schemas/lead";
import { QualificationModal } from "@/components/QualificationModal";
import { BookingConfirmation } from "@/components/BookingConfirmation";

const starterChips = [
  "See active listings & pricing",
  "Schedule a private tour",
  "Get a home valuation",
];

function extractCompassUrl(text: string): string | null {
  const matches = text.match(/https?:\/\/[^\s<>"']+/gi) || [];

  for (const match of matches) {
    const cleaned = match.replace(/[),.;!?]+$/, "");

    try {
      const url = new URL(cleaned);

      if (
        url.protocol === "https:" &&
        ["compass.com", "www.compass.com"].includes(url.hostname) &&
        !url.username &&
        !url.password
      ) {
        return url.toString();
      }
    } catch {
      // Ignore invalid URLs.
    }
  }

  return null;
}

type ContactPrefill = {
  intent?: "Buy" | "Sell" | "Both" | "Rent/Other";
  targetPropertyOrArea?: string;
  primaryQuestionSummary?: string;
  compassListingUrl?: string;
};

export function ChatInterface({
  listing,
  selling,
}: {
  listing?: Listing;
  selling: boolean;
}) {
  const [input, setInput] = useState("");
  const [contactOpen, setContactOpen] = useState(false);
  const [contactReady, setContactReady] = useState(false);
  const [bookingUrl, setBookingUrl] = useState("");
  const [compassListingUrl, setCompassListingUrl] = useState("");
  const [prefill, setPrefill] = useState<ContactPrefill>({});
  const [contactPromptMessageId, setContactPromptMessageId] =
    useState<string | null>(null);

  const messagesRef = useRef<UIMessage[]>([]);

  const addToolOutputRef = useRef<((args: any) => void) | null>(null);

  const initialMessages: UIMessage[] = [
    {
      id: "welcome",
      role: "assistant",
      parts: [
        {
          type: "text",
          text: selling
            ? "Welcome. Thinking about selling? I can help you understand the process and arrange a conversation about your home's value."
            : listing
              ? `Welcome. I can help with details about ${listing.address}, or answer broader questions about buying and selling. What would you like to know?`
              : "Welcome. I'm here to help you explore your next move. Ask about the buying or selling process, available properties, or what a first conversation might look like.",
        },
      ],
    },
  ];

  const {
    messages,
    sendMessage,
    status,
    addToolOutput,
  } = useChat({
    transport: new DefaultChatTransport({
      api: "/api/chat",
      body: {
        listingContextId: listing?.id,
      },
    }),

    messages: initialMessages,

    sendAutomaticallyWhen:
      lastAssistantMessageIsCompleteWithToolCalls,

    onError: (error) => {
      console.error("CHAT FRONTEND ERROR:", error);
    },

    onToolCall: ({ toolCall }) => {
      if (toolCall.toolName === "triggerQualificationModal") {
        const toolInput = toolCall.input as Record<string, unknown>;

        // Associate the contact card with the assistant message
        // that initiated the contact handoff.
        const triggeringMessage = [...messagesRef.current]
          .reverse()
          .find((message) => message.role === "assistant");

        if (triggeringMessage) {
          setContactPromptMessageId(triggeringMessage.id);
        }

        setPrefill({
          intent:
            ["Buy", "Sell", "Both", "Rent/Other"].includes(
              String(toolInput.detectedIntent)
            )
              ? (String(toolInput.detectedIntent) as ContactPrefill["intent"])
              : selling
                ? "Sell"
                : "Buy",

          targetPropertyOrArea:
            String(toolInput.targetPropertyOrArea || "") ||
            listing?.address ||
            "",

          primaryQuestionSummary:
            String(toolInput.conversationSummary || "") ||
            "Prospect requested a consultation.",

          compassListingUrl,
        });

        // Prepare the form and show the notification.
        // The visitor must click a button to open it.
        setContactReady(true);

        addToolOutputRef.current?.({
          tool: "triggerQualificationModal",
          toolCallId: toolCall.toolCallId,
          output: {
            success: true,
            message:
              "The contact form is ready. A Contact Zoe button is visible to the visitor. The visitor can open it whenever they choose.",
          },
        });
      }
    },
  });

  // Keep the latest messages available to the tool callback.
  messagesRef.current = messages;

  addToolOutputRef.current = addToolOutput;

  const isLoading =
    status === "submitted" || status === "streaming";

  function handleFormSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const message = input.trim();

    if (!message || isLoading) return;

    const detectedUrl = extractCompassUrl(message);

    if (detectedUrl) {
      setCompassListingUrl(detectedUrl);

      setPrefill((current) => ({
        ...current,
        compassListingUrl: detectedUrl,
      }));
    }

    setInput("");
    sendMessage({ text: message });
  }

  async function submitLead(data: Record<string, unknown>) {
    const transcript = messages
      .slice(-12)
      .map((message) => ({
        role: message.role as "user" | "assistant",
        content: message.parts
          .filter((part) => part.type === "text")
          .map((part) => part.text)
          .join("\n"),
      }))
      .filter((message) => message.content.trim().length > 0);

    const response = await fetch("/api/leads", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        ...data,

        compassListingUrl:
          String(
            data.compassListingUrl ||
              compassListingUrl ||
              ""
          ) || undefined,

        primaryQuestionSummary: String(
          data.primaryQuestionSummary ||
            "Prospect requested a consultation."
        ),

        chatTranscriptSnippet: transcript,
      }),
    });

    const result = await response.json();

    if (!response.ok) {
      throw new Error(
        result.error || "Unable to submit your details."
      );
    }

    setBookingUrl(result.bookingUrl);
    setContactOpen(false);
  }

  function handleTextareaKeyDown(
    event: KeyboardEvent<HTMLTextAreaElement>
  ) {
    if (event.key === "Enter" && !event.shiftKey) {
      event.preventDefault();
      event.currentTarget.form?.requestSubmit();
    }
  }

  function handleStarterClick(message: string) {
    if (!isLoading) {
      sendMessage({ text: message });
    }
  }

  function openContact() {
    setPrefill((current) => ({
      ...current,
      intent: current.intent || (selling ? "Sell" : "Buy"),
      targetPropertyOrArea:
        current.targetPropertyOrArea || listing?.address || "",
      compassListingUrl:
        compassListingUrl || current.compassListingUrl || "",
    }));

    setContactOpen(true);
    setContactReady(false);
  }

  return (
    <div className="flex h-full min-h-0 flex-col">
      <div className="flex min-h-0 flex-1">
        {/* CHAT */}
        <section className="flex min-w-0 flex-1 flex-col">
          <header className="flex items-center justify-between border-b border-neutral-200 px-5 py-4">
            <div className="flex items-center gap-3">
              <div className="flex h-9 w-9 items-center justify-center rounded-full border border-neutral-300">
                <Sparkles size={15} />
              </div>

              <div>
                <p className="text-sm font-medium">
                  Your real estate concierge
                </p>
                <p className="mt-0.5 text-[10px] text-neutral-500">
                  Here to help with your next move
                </p>
              </div>
            </div>

            {/* ALWAYS-VISIBLE CONTACT BUTTON */}
            <button
              type="button"
              onClick={openContact}
              aria-label="Open contact form for Zoe Gale"
              className={`relative flex shrink-0 items-center gap-2 border px-3 py-2 text-[11px] transition-colors ${
                contactReady
                  ? "border-neutral-800 bg-neutral-900 text-white"
                  : "border-neutral-300 bg-white text-neutral-800 hover:border-neutral-800"
              }`}
            >
              {contactReady ? (
                <Sparkles size={13} />
              ) : (
                <CalendarDays size={13} />
              )}

              <span className="hidden sm:inline">
                Contact Zoe
              </span>

              {contactReady && (
                <span
                  aria-label="Contact form ready"
                  className="absolute -right-1 -top-1 h-2.5 w-2.5 rounded-full border-2 border-white bg-[#B69A65]"
                />
              )}
            </button>
          </header>

          {bookingUrl ? (
            <div className="min-h-0 flex-1 overflow-y-auto">
              <BookingConfirmation bookingUrl={bookingUrl} />
            </div>
          ) : (
            <>
              <div
                className="chat-scroll flex-1 space-y-5 overflow-y-auto px-5 py-6"
                aria-live="polite"
              >
                {messages.map((message) => (
                  <div
                    key={message.id}
                    className={`flex ${
                      message.role === "user"
                        ? "justify-end"
                        : "justify-start"
                    }`}
                  >
                    <div className="flex max-w-[88%] flex-col items-start gap-2">
                      {/* CHAT MESSAGE */}
                      <div
                        className={`whitespace-pre-wrap px-4 py-3 text-[13px] leading-6 ${
                          message.role === "user"
                            ? "bg-[#171717] text-white"
                            : "bg-[#f4f4f2] text-neutral-800"
                        }`}
                      >
                        {message.parts.map((part, index) => {
                          if (part.type === "text") {
                            return (
                              <span key={index}>
                                {part.text}
                              </span>
                            );
                          }

                          return null;
                        })}
                      </div>

                      {/* CONTACT CARD: ONLY ON THE MESSAGE THAT TRIGGERED THE TOOL */}
                      {message.role === "assistant" &&
                        message.id === contactPromptMessageId && (
                          <button
                            type="button"
                            onClick={openContact}
                            className="group w-full max-w-[340px] border border-[#d8d1c4] bg-[#faf9f6] p-3 text-left transition-all hover:border-[#a99470] hover:bg-[#f5f2eb]"
                          >
                            <div className="flex items-center gap-2">
                              <div className="flex h-8 w-8 shrink-0 items-center justify-center border border-[#e5dfd3] bg-white">
                                <CalendarDays
                                  size={15}
                                  className="text-[#a99470]"
                                />
                              </div>

                              <div className="min-w-0 flex-1">
                                <p className="text-[12px] font-medium text-neutral-900">
                                  Connect with Zoe
                                </p>
                              </div>

                              <ArrowUpRight
                                size={15}
                                className="shrink-0 text-neutral-400 transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-neutral-900"
                              />
                            </div>
                          </button>
                        )}
                    </div>
                  </div>
                ))}

                {isLoading && (
                  <div className="text-xs text-neutral-400">
                    Concierge is thinking…
                  </div>
                )}

                {messages.length <= 1 && (
                  <div className="pt-3">
                    <p className="mb-3 text-[9px] uppercase tracking-[.2em] text-neutral-500">
                      A few ways to begin
                    </p>

                    <div className="flex flex-wrap gap-2">
                      {starterChips.map((chip) => (
                        <button
                          key={chip}
                          type="button"
                          disabled={isLoading}
                          onClick={() => handleStarterClick(chip)}
                          className="secondary-btn text-left text-[11px] disabled:opacity-40"
                        >
                          {chip}
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </div>

              <form
                onSubmit={handleFormSubmit}
                className="border-t border-neutral-200 p-4"
              >
                <div className="flex items-end gap-2 border border-neutral-300 p-2 focus-within:border-neutral-800">
                  <textarea
                    value={input}
                    onChange={(event) => setInput(event.target.value)}
                    onKeyDown={handleTextareaKeyDown}
                    placeholder="Ask about a property or your next move…"
                    rows={2}
                    className="max-h-28 min-h-[44px] flex-1 resize-none bg-transparent px-2 py-2 text-[13px] outline-none placeholder:text-neutral-400"
                  />

                  <button
                    type="submit"
                    disabled={!input.trim() || isLoading}
                    aria-label="Send message"
                    className="mb-1 flex h-9 w-9 items-center justify-center bg-[#171717] text-white disabled:opacity-30"
                  >
                    <ArrowUp size={17} />
                  </button>
                </div>

                <p className="mt-2 text-center text-[9px] text-neutral-400">
                  AI-generated information is introductory and should be
                  confirmed with your agent.
                </p>
              </form>
            </>
          )}
        </section>

        {/* CONTACT PANEL: CHAT REMAINS VISIBLE */}
        {contactOpen && (
          <aside className="fixed inset-0 z-50 flex justify-end bg-black/25 md:relative md:inset-auto md:z-10 md:w-[390px] md:shrink-0 md:border-l md:border-neutral-200 md:bg-white">
            <div className="flex h-full w-full max-w-[440px] flex-col overflow-y-auto bg-white shadow-xl md:max-w-none md:shadow-none">
              <div className="flex items-center justify-between border-b border-neutral-200 px-5 py-4">
                <div>
                  <p className="text-[9px] uppercase tracking-[.2em] text-neutral-500">
                    Personal consultation
                  </p>
                  <h2 className="mt-1 text-sm font-medium">
                    Connect with Zoe Gale
                  </h2>
                </div>

                <button
                  type="button"
                  onClick={() => setContactOpen(false)}
                  aria-label="Close contact panel"
                  className="flex h-8 w-8 items-center justify-center text-neutral-500 hover:text-neutral-900"
                >
                  <X size={17} />
                </button>
              </div>

              <div className="min-h-0 flex-1 overflow-y-auto p-5">
                <QualificationModal
                  key={JSON.stringify(prefill)}
                  embedded
                  onClose={() => setContactOpen(false)}
                  onSubmit={submitLead}
                  initialValues={{
                    intent: selling ? "Sell" : "Buy",
                    targetPropertyOrArea: listing?.address || "",
                    primaryQuestionSummary:
                      "Prospect requested a consultation.",
                    ...prefill,
                    compassListingUrl:
                      compassListingUrl ||
                      prefill.compassListingUrl ||
                      "",
                  }}
                />
              </div>
            </div>
          </aside>
        )}
      </div>
    </div>
  );
}
