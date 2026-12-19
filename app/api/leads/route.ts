
import { NextResponse } from "next/server";
import { Resend } from "resend";

import { LeadQualificationSchema } from "@/lib/schemas/lead";
import {
  buildAgentBrief,
  buildCompassPlainText,
} from "@/lib/email";

export const runtime = "nodejs";

export async function POST(request: Request) {
  try {
    const body: unknown = await request.json();

    const parsed = LeadQualificationSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        {
          error: "Validation failed",
          details: parsed.error.flatten(),
        },
        { status: 400 }
      );
    }

    const data = parsed.data;

    const apiKey = process.env.RESEND_API_KEY;
    const fromEmail = process.env.RESEND_FROM_EMAIL;
    const agentEmail = process.env.AGENT_NOTIFICATION_EMAIL;
    const calComBaseUrl = process.env.NEXT_PUBLIC_CAL_COM_BASE_URL;

    if (!apiKey || !fromEmail || !agentEmail) {
      return NextResponse.json(
        {
          error:
            "Email service is not fully configured. Check RESEND_API_KEY, RESEND_FROM_EMAIL, and AGENT_NOTIFICATION_EMAIL.",
        },
        { status: 503 }
      );
    }

    if (!calComBaseUrl) {
      return NextResponse.json(
        {
          error:
            "Booking service is not configured. Check NEXT_PUBLIC_CAL_COM_BASE_URL.",
        },
        { status: 503 }
      );
    }

    const bookingUrl = new URL(calComBaseUrl);

    bookingUrl.searchParams.set("name", data.fullName);
    bookingUrl.searchParams.set("email", data.email);

    const bookingNotes = [
      `[${data.intent} | ${data.timeline} | ${data.financingStatus}]`,
      data.primaryQuestionSummary,
      data.compassListingUrl
        ? `Compass listing: ${data.compassListingUrl}`
        : "",
    ]
      .filter(Boolean)
      .join("\n\n");

    bookingUrl.searchParams.set("notes", bookingNotes);

    const resend = new Resend(apiKey);

    const agentResult = await resend.emails.send({
      from: fromEmail,
      to: agentEmail,
      subject: `[New Qualified ${data.intent} Lead] ${data.fullName} — ${data.targetPropertyOrArea}`,
      html: buildAgentBrief(data),
    });

    if (agentResult.error) {
      console.error(
        "Agent notification email failed:",
        agentResult.error
      );

      return NextResponse.json(
        {
          error: "Unable to send your inquiry. Please try again.",
        },
        { status: 500 }
      );
    }

    // Optional plain-text Compass CRM ingestion email.
    // This does not prevent the main agent notification from succeeding.
    const compassIngestionEmail =
      process.env.COMPASS_LEAD_INGESTION_EMAIL;

    if (compassIngestionEmail) {
      try {
        const compassResult = await resend.emails.send({
          from: fromEmail,
          to: compassIngestionEmail,
          subject: `[New Lead] ${data.fullName} — ${data.targetPropertyOrArea}`,
          text: buildCompassPlainText(data),
        });

        if (compassResult.error) {
          console.error(
            "Compass ingestion email failed:",
            compassResult.error
          );
        }
      } catch (error) {
        console.error(
          "Compass ingestion email error:",
          error
        );
      }
    }

    return NextResponse.json({
      success: true,
      leadId: crypto.randomUUID(),
      bookingUrl: bookingUrl.toString(),
    });
  } catch (error) {
    console.error("Lead submission error:", error);

    return NextResponse.json(
      {
        error: "Unable to process your inquiry right now.",
      },
      { status: 500 }
    );
  }
}
