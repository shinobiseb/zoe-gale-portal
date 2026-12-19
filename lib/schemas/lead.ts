
import { z } from "zod";

export const ListingSchema = z.object({
  id: z.string(),
  address: z.string(),
  neighborhood: z.string(),
  price: z.number(),
  bedrooms: z.number(),
  bathrooms: z.number(),
  sqft: z.number(),
  propertyType: z.enum([
    "Condo",
    "Co-op",
    "Townhouse",
    "Single Family",
  ]),
  monthlyMaintenanceOrHOA: z.number().optional(),
  taxesMonthly: z.number().optional(),
  status: z.enum(["Active", "In Contract", "Coming Soon"]),
  highlights: z.array(z.string()),
  faqNotes: z.string(),
  listingUrl: z.string().url(),
});

export const AgentKnowledgeBaseSchema = z.object({
  agentProfile: z.object({
    name: z.string(),
    brokerage: z.string(),
    serviceAreas: z.array(z.string()),
    calComBookingUrl: z.string().url(),
  }),
  listings: z.array(ListingSchema),
  generalFaqs: z.object({
    buyingProcess: z.string(),
    sellingProcess: z.string(),
    financingAndPreApproval: z.string(),
    commissionAndRepresentation: z.string(),
  }),
});

export const ChatMessageSnippetSchema = z.object({
  role: z.enum(["user", "assistant"]),
  content: z.string(),
});

const CompassListingUrlSchema = z
  .string()
  .url("Enter a valid Compass listing URL.")
  .max(2048)
  .refine((value) => {
    try {
      const url = new URL(value);

      return (
        url.protocol === "https:" &&
        ["compass.com", "www.compass.com"].includes(url.hostname) &&
        !url.username &&
        !url.password
      );
    } catch {
      return false;
    }
  }, "The listing URL must belong to the official Compass website.");

export const LeadQualificationSchema = z.object({
  fullName: z
    .string()
    .min(2, "Full name is required")
    .max(100),

  email: z
    .string()
    .email("Valid email address is required"),

  phone: z
    .string()
    .min(7, "Valid phone number is required")
    .max(25),

  intent: z.enum(["Buy", "Sell", "Both", "Rent/Other"]),

  targetPropertyOrArea: z
    .string()
    .min(2, "Target neighborhood or listing is required")
    .max(200),

  budgetRange: z
    .string()
    .min(1, "Budget or estimated home value required")
    .max(100),

  timeline: z.enum([
    "Immediately (0-30 days)",
    "1-3 Months",
    "3-6 Months",
    "6+ Months / Just Browsing",
  ]),

  financingStatus: z.enum([
    "Pre-Approved",
    "Cash Buyer",
    "Need Lender Intro",
    "Not Applicable (Seller)",
  ]),

  primaryQuestionSummary: z
    .string()
    .min(5)
    .max(1000),

  chatTranscriptSnippet: z
    .array(ChatMessageSnippetSchema)
    .max(30)
    .optional(),

  compassListingUrl: CompassListingUrlSchema.optional(),
});

export type Listing = z.infer<typeof ListingSchema>;
export type AgentKnowledgeBase = z.infer<
  typeof AgentKnowledgeBaseSchema
>;
export type LeadQualification = z.infer<
  typeof LeadQualificationSchema
>;
