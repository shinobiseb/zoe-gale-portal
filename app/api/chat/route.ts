
import { google } from "@ai-sdk/google";
import {
  convertToModelMessages,
  stepCountIs,
  streamText,
  tool,
  type UIMessage,
} from "ai";
import { z } from "zod";

import { knowledgeBase, getListingById } from "@/lib/knowledge-base";
import { buildSystemPrompt } from "@/lib/prompts";
import { rateLimit } from "@/lib/rate-limit";

export const runtime = "nodejs";

const additionalInstructions = `
### COMPASS LISTING LINKS AND CONTACT FORM

- Visitors may paste a Compass listing URL into the conversation.
- Do not attempt to retrieve, scrape, fetch, or summarize the URL.
- Do not claim to have inspected or verified the listing.
- Acknowledge that you received the link and can pass it along to Zoe.
- The visitor can ask questions about the property or request a private tour.
- When the visitor explicitly agrees to a consultation, private tour, or contact from Zoe, call triggerQualificationModal.
- The contact form automatically includes any Compass listing URL the visitor previously shared.
- Never open the contact form merely because a visitor pasted a link or asked a property question.
- Never invent property details based on a URL.
- Continue to follow the existing knowledge-base grounding and Fair Housing rules.
`;

export async function POST(request: Request) {
  try {
    const forwardedFor = request.headers.get("x-forwarded-for");
    const ip = forwardedFor?.split(",")[0]?.trim() || "unknown";

    const limit = rateLimit(ip);

    if (!limit.success) {
      return Response.json(
        { error: "Rate limit exceeded. Please try again shortly." },
        { status: 429 }
      );
    }

    const body: unknown = await request.json();

    if (!body || typeof body !== "object") {
      return Response.json(
        { error: "Invalid request body." },
        { status: 400 }
      );
    }

    const payload = body as {
      messages?: unknown;
      listingContextId?: unknown;
    };

    if (
      !Array.isArray(payload.messages) ||
      payload.messages.length === 0
    ) {
      return Response.json(
        { error: "Messages must be a non-empty array." },
        { status: 400 }
      );
    }

    if (
      payload.listingContextId !== undefined &&
      typeof payload.listingContextId !== "string"
    ) {
      return Response.json(
        { error: "Invalid listing context." },
        { status: 400 }
      );
    }

    if (!process.env.GOOGLE_GENERATIVE_AI_API_KEY) {
      return Response.json(
        {
          error:
            "AI service is not configured. Add GOOGLE_GENERATIVE_AI_API_KEY.",
        },
        { status: 503 }
      );
    }

    const activeListing = getListingById(
      payload.listingContextId as string | undefined
    );

    const systemPrompt = [
      buildSystemPrompt(knowledgeBase, activeListing),
      additionalInstructions,
    ].join("\n\n");

    const result = streamText({
      model: google("gemini-3.5-flash-lite"),

      system: systemPrompt,

      messages: await convertToModelMessages(
        payload.messages as UIMessage[]
      ),

      tools: {
        triggerQualificationModal: tool({
          description:
            "Opens the contact form only after the visitor explicitly agrees to schedule a private tour, requests a consultation, or agrees to be contacted by Zoe. Do not call this tool merely because the visitor shares a Compass URL or asks a property question.",

          inputSchema: z.object({
            detectedIntent: z
              .enum(["Buy", "Sell", "Both", "Rent/Other"])
              .optional(),

            targetPropertyOrArea: z.string().optional(),

            conversationSummary: z.string(),
          }),
        }),
      },

      onError: ({ error }) => {
        console.error("GEMINI STREAM ERROR:", error);
      },

      stopWhen: stepCountIs(3),
    });

    return result.toUIMessageStreamResponse();
  } catch (error) {
    console.error("Chat route error:", error);

    return Response.json(
      { error: "Unable to process the conversation right now." },
      { status: 500 }
    );
  }
}
