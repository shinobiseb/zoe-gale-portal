import { google } from "@ai-sdk/google";
import { streamText, tool } from "ai";
import { z } from "zod";
import { knowledgeBase, getListingById } from "@/lib/knowledge-base";
import { buildSystemPrompt } from "@/lib/prompts";
import { rateLimit } from "@/lib/rate-limit";

export const runtime = "nodejs";

export async function POST(request: Request) {
  try {
    const forwardedFor = request.headers.get("x-forwarded-for");
    const ip = forwardedFor?.split(",")[0]?.trim() || "unknown";
    const limit = rateLimit(ip);
    if (!limit.success) return Response.json({ error: "Rate limit exceeded. Please try again shortly." }, { status: 429 });

    const body: unknown = await request.json();
    if (!body || typeof body !== "object") return Response.json({ error: "Invalid request body." }, { status: 400 });
    const payload = body as { messages?: unknown; listingContextId?: unknown };
    if (!Array.isArray(payload.messages) || payload.messages.length === 0) {
      return Response.json({ error: "Messages must be a non-empty array." }, { status: 400 });
    }
    if (payload.listingContextId !== undefined && typeof payload.listingContextId !== "string") {
      return Response.json({ error: "Invalid listing context." }, { status: 400 });
    }
    if (!process.env.GOOGLE_GENERATIVE_AI_API_KEY) {
      return Response.json({ error: "AI service is not configured. Add GOOGLE_GENERATIVE_AI_API_KEY." }, { status: 503 });
    }

    const activeListing = getListingById(payload.listingContextId as string | undefined);
    const result = streamText({
      model: google("gemini-3.5-flash-lite"),     
      system: buildSystemPrompt(knowledgeBase, activeListing),
      messages: payload.messages as never[],
      tools: {
        triggerQualificationModal: tool({
          description: "Opens the structured quick-intake form so the user can enter contact details, budget, and timeline to unlock calendar booking.",
          parameters: z.object({
            detectedIntent: z.enum(["Buy", "Sell", "Both", "Rent/Other"]).optional(),
            targetPropertyOrArea: z.string().optional(),
            conversationSummary: z.string()
          })
        }),
        submitLeadQualification: tool({
          description: "Submits complete lead qualification data collected during conversation to unlock the booking scheduler.",
          parameters: z.object({
            fullName: z.string().min(2),
            email: z.string().email(),
            phone: z.string().min(7),
            intent: z.enum(["Buy", "Sell", "Both", "Rent/Other"]),
            targetPropertyOrArea: z.string().min(2),
            budgetRange: z.string().min(1),
            timeline: z.enum(["Immediately (0-30 days)", "1-3 Months", "3-6 Months", "6+ Months / Just Browsing"]),
            financingStatus: z.enum(["Pre-Approved", "Cash Buyer", "Need Lender Intro", "Not Applicable (Seller)"]),
            primaryQuestionSummary: z.string().min(5).max(1000)
          })
        })
      },
      onError: ({ error }) => {
  console.error("GEMINI STREAM ERROR:", error);
},
onError: ({ error }) => {
  console.error("GEMINI STREAM ERROR:", error);
},
      maxSteps: 3
    });
    return result.toDataStreamResponse();
  } catch (error) {
    console.error("Chat route error:", error);
    return Response.json({ error: "Unable to process the conversation right now." }, { status: 500 });
  }
}
