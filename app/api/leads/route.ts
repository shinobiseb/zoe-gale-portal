import { Resend } from "resend";
import { LeadQualificationSchema } from "@/lib/schemas/lead";
import { buildAgentBrief, buildCompassPlainText } from "@/lib/email";

export const runtime = "nodejs";

export async function POST(request: Request) {
  try {
    const body: unknown = await request.json();
    const parsed = LeadQualificationSchema.safeParse(body);
    if (!parsed.success) {
      return Response.json({ error: "Validation failed", details: parsed.error.flatten() }, { status: 400 });
    }

    const data = parsed.data;
    const apiKey = process.env.RESEND_API_KEY;
    const from = process.env.RESEND_FROM_EMAIL;
    const agentEmail = process.env.AGENT_NOTIFICATION_EMAIL;
    if (!apiKey || !from || !agentEmail) {
      return Response.json({ error: "Email service is not fully configured. Check RESEND_API_KEY, RESEND_FROM_EMAIL, and AGENT_NOTIFICATION_EMAIL." }, { status: 503 });
    }

    const resend = new Resend(apiKey);
    const subject = `[New Qualified ${data.intent} Lead] ${data.fullName} — ${data.targetPropertyOrArea}`;
    const tasks: Promise<unknown>[] = [
      resend.emails.send({
        from, to: agentEmail, subject, html: buildAgentBrief(data)
      }).then((result) => {
        if (result.error) throw new Error(result.error.message);
        return result;
      })
    ];

    if (process.env.COMPASS_LEAD_INGESTION_EMAIL) {
      tasks.push(resend.emails.send({
        from,
        to: process.env.COMPASS_LEAD_INGESTION_EMAIL,
        subject: `New Lead: ${data.fullName}`,
        text: buildCompassPlainText(data)
      }).then((result) => {
        if (result.error) throw new Error(result.error.message);
        return result;
      }));
    }

    const settled = await Promise.allSettled(tasks);
    
    const primary = settled[0];
    if (primary.status === "rejected") {
  console.error("Resend email failed:", primary.reason);

  const mailto = `mailto:${encodeURIComponent(agentEmail)}?subject=${encodeURIComponent(subject)}`;

  return Response.json(
      {
        error: "Dispatch failed",
        details: String(primary.reason),
        fallbackMailto: mailto
      },
      { status: 500 }
    );
  }

  console.log("Resend email accepted:", primary.value);

    const bookingBase = process.env.NEXT_PUBLIC_CAL_COM_BASE_URL;
    if (!bookingBase) return Response.json({ error: "Booking URL is not configured." }, { status: 503 });

    const bookingUrl = new URL(bookingBase);
    bookingUrl.searchParams.set("name", data.fullName);
    bookingUrl.searchParams.set("email", data.email);
    bookingUrl.searchParams.set("notes", `[${data.intent} | ${data.timeline} | ${data.financingStatus}] ${data.primaryQuestionSummary}`);

    return Response.json({
      success: true,
      leadId: crypto.randomUUID(),
      bookingUrl: bookingUrl.toString(),
      compassDispatch: settled[1]?.status ?? "not_configured"
    });
  } catch (error) {
    console.error("Lead route error:", error);
    return Response.json({ error: "Unable to dispatch lead information." }, { status: 500 });
  }
}
