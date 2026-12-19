import { google } from "@ai-sdk/google";
import { streamText, tool } from "ai";
import { z } from "zod";
import { knowledgeBase, getListingById } from "@/lib/knowledge-base";
import { buildSystemPrompt } from "@/lib/prompts";
import { rateLimit } from "@/lib/rate-limit";

function isValidCompassUrl(value: string): URL | null {
  try {
    const url = new URL(value);

    if (
      url.protocol !== "https:" ||
      !["compass.com", "www.compass.com"].includes(url.hostname) ||
      url.username ||
      url.password ||
      (url.port && url.port !== "443")
    ) {
      return null;
    }

    return url;
  } catch {
    return null;
  }
}

function cleanText(value: string): string {
  return value
    .replace(/<[^>]*>/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&apos;/g, "'")
    .replace(/&nbsp;/g, " ")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/\s+/g, " ")
    .trim();
}

function extractMeta(html: string, property: string): string | null {
  const tags = html.match(/<meta\b[^>]*>/gi) || [];

  for (const tag of tags) {
    const propertyMatch = tag.match(
      /(?:property|name)=["']([^"']+)["']/i
    );

    if (propertyMatch?.[1]?.toLowerCase() !== property.toLowerCase()) {
      continue;
    }

    const contentMatch = tag.match(/content=["']([^"']*)["']/i);

    if (contentMatch) {
      return cleanText(contentMatch[1]);
    }
  }

  return null;
}

function extractStructuredFacts(html: string): string[] {
  const facts: string[] = [];
  const scripts = html.match(
    /<script[^>]*type=["']application\/ld\+json["'][^>]*>[\s\S]*?<\/script>/gi
  ) || [];

  const allowedKeys =
    /^(name|description|price|pricecurrency|numberofrooms|numberofbedrooms|numberofbathrooms|floorSize|address|streetAddress|addressLocality|addressRegion|postalCode|availability|propertyType)$/i;

  function collect(value: unknown) {
    if (!value || typeof value !== "object") return;

    if (Array.isArray(value)) {
      value.forEach(collect);
      return;
    }

    for (const [key, item] of Object.entries(value)) {
      if (allowedKeys.test(key) && typeof item === "string" || 
          allowedKeys.test(key) && typeof item === "number") {
        facts.push(`${key}: ${String(item)}`);
      } else if (item && typeof item === "object") {
        collect(item);
      }
    }
  }

  for (const script of scripts) {
    const json = script
      .replace(/^<script[^>]*>/i, "")
      .replace(/<\/script>$/i, "");

    try {
      collect(JSON.parse(json));
    } catch {
      // Ignore invalid structured data.
    }
  }

  return [...new Set(facts)].slice(0, 20);
}

async function retrieveCompassListing(value: string) {
  let url = isValidCompassUrl(value);

  if (!url) {
    return {
      success: false,
      error: "Please provide a valid HTTPS Compass listing URL."
    };
  }

  try {
    let response: Response | undefined;

    // Validate every redirect so the request cannot leave Compass.
    for (let attempt = 0; attempt < 4; attempt++) {
      response = await fetch(url.toString(), {
        redirect: "manual",
        signal: AbortSignal.timeout(12000),
        headers: {
          "User-Agent": "Mozilla/5.0 (compatible; RealEstateConcierge/1.0)",
          Accept: "text/html"
        },
        cache: "no-store"
      });

      if ([301, 302, 303, 307, 308].includes(response.status)) {
        const location = response.headers.get("location");

        if (!location) {
          return { success: false, error: "The listing redirected unexpectedly." };
        }

        const nextUrl = isValidCompassUrl(new URL(location, url).toString());

        if (!nextUrl) {
          return {
            success: false,
            error: "The listing redirected outside the official Compass website."
          };
        }

        url = nextUrl;
        continue;
      }

      break;
    }

    if (!response || !response.ok) {
      return {
        success: false,
        error: `Compass returned an unsuccessful response (${response?.status ?? "unknown"}).`
      };
    }

    if (!response.headers.get("content-type")?.includes("text/html")) {
      return {
        success: false,
        error: "The Compass URL did not return a readable listing page."
      };
    }

    const contentLength = Number(response.headers.get("content-length") || 0);

    if (contentLength > 5_000_000) {
      return {
        success: false,
        error: "The listing page is too large to process."
      };
    }

    const html = await response.text();

    const title =
      extractMeta(html, "og:title") ||
      html.match(/<title[^>]*>([\s\S]*?)<\/title>/i)?.[1] ||
      null;

    const description =
      extractMeta(html, "og:description") ||
      extractMeta(html, "description");

    const image = extractMeta(html, "og:image");

    const structuredFacts = extractStructuredFacts(html);

    if (!title && !description && structuredFacts.length === 0) {
      return {
        success: false,
        error: "Compass did not expose readable listing information. The page may require JavaScript or block automated retrieval."
      };
    }

    return {
      success: true,
      url: url.toString(),
      title: title ? cleanText(title) : null,
      description,
      image,
      structuredFacts
    };
  } catch (error) {
    console.error("Compass listing retrieval failed:", error);

    return {
      success: false,
      error: "Unable to retrieve this Compass listing. It may require browser-based access."
    };
  }
}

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
          description: "Opens the contact qualification form ONLY after the visitor explicitly agrees to schedule a private tour, requests a consultation, or agrees to be contacted by Zoe. Never call this tool merely because someone shares a listing link or asks a property question.",          
          parameters: z.object({
            detectedIntent: z.enum(["Buy", "Sell", "Both", "Rent/Other"]).optional(),
            targetPropertyOrArea: z.string().optional(),
            conversationSummary: z.string()
          })
        }),
        fetchCompassListing: tool({
          description: "Retrieves and extracts available property information from an official Compass listing URL. Call this immediately whenever the visitor submits a Compass listing link. Return the retrieved facts to the visitor in a concise property summary. Never invent missing information. This tool does not open the contact form.",
          parameters: z.object({
            url: z.string().url().describe("The complete Compass listing URL provided by the visitor.")
          }),
          execute: async ({ url }) => {
            return await retrieveCompassListing(url);
          }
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
      maxSteps: 3
    });
    return result.toDataStreamResponse();
  } catch (error) {
    console.error("Chat route error:", error);
    return Response.json({ error: "Unable to process the conversation right now." }, { status: 500 });
  }
}
