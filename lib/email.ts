
import type { LeadQualification } from "@/lib/schemas/lead";

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function propertyLinkHtml(data: LeadQualification): string {
  if (!data.compassListingUrl) {
    return `
      <tr>
        <td style="padding:10px;border-bottom:1px solid #eee;">
          <strong>Compass Listing</strong>
        </td>
        <td style="padding:10px;border-bottom:1px solid #eee;">
          No listing URL provided
        </td>
      </tr>
    `;
  }

  const safeUrl = escapeHtml(data.compassListingUrl);

  return `
    <tr>
      <td style="padding:10px;border-bottom:1px solid #eee;">
        <strong>Compass Listing</strong>
      </td>
      <td style="padding:10px;border-bottom:1px solid #eee;">
        <a href="${safeUrl}" target="_blank" rel="noopener noreferrer">
          View original Compass listing
        </a>
      </td>
    </tr>
  `;
}

export function buildAgentBrief(data: LeadQualification): string {
  const transcript = data.chatTranscriptSnippet?.length
    ? data.chatTranscriptSnippet
        .map(
          (message) => `
            <p style="margin:8px 0;">
              <strong>${escapeHtml(message.role.toUpperCase())}:</strong>
              ${escapeHtml(message.content)}
            </p>
          `
        )
        .join("")
    : "<p>No transcript available.</p>";

  const phone = escapeHtml(data.phone);
  const safeName = escapeHtml(data.fullName);

  return `
    <!DOCTYPE html>
    <html>
      <body style="font-family:Arial,sans-serif;color:#222;line-height:1.5;">
        <div style="max-width:680px;margin:0 auto;padding:24px;">

          <h2 style="margin-bottom:4px;">
            New Qualified ${escapeHtml(data.intent)} Lead
          </h2>

          <p style="color:#666;margin-top:0;">
            Compass AI Real Estate Concierge
          </p>

          <div style="background:#f4f4f2;padding:18px;margin:20px 0;">
            <h3 style="margin-top:0;">
              Questions Already Answered by AI
            </h3>
            <p style="margin-bottom:0;">
              ${escapeHtml(data.primaryQuestionSummary)}
            </p>
          </div>

          <h3>Lead Information</h3>

          <table style="width:100%;border-collapse:collapse;">
            <tr>
              <td style="padding:10px;border-bottom:1px solid #eee;">
                <strong>Name</strong>
              </td>
              <td style="padding:10px;border-bottom:1px solid #eee;">
                ${safeName}
              </td>
            </tr>

            <tr>
              <td style="padding:10px;border-bottom:1px solid #eee;">
                <strong>Email</strong>
              </td>
              <td style="padding:10px;border-bottom:1px solid #eee;">
                <a href="mailto:${escapeHtml(data.email)}">
                  ${escapeHtml(data.email)}
                </a>
              </td>
            </tr>

            <tr>
              <td style="padding:10px;border-bottom:1px solid #eee;">
                <strong>Phone</strong>
              </td>
              <td style="padding:10px;border-bottom:1px solid #eee;">
                ${phone}
              </td>
            </tr>

            <tr>
              <td style="padding:10px;border-bottom:1px solid #eee;">
                <strong>Intent</strong>
              </td>
              <td style="padding:10px;border-bottom:1px solid #eee;">
                ${escapeHtml(data.intent)}
              </td>
            </tr>

            <tr>
              <td style="padding:10px;border-bottom:1px solid #eee;">
                <strong>Property / Area</strong>
              </td>
              <td style="padding:10px;border-bottom:1px solid #eee;">
                ${escapeHtml(data.targetPropertyOrArea)}
              </td>
            </tr>

            ${propertyLinkHtml(data)}

            <tr>
              <td style="padding:10px;border-bottom:1px solid #eee;">
                <strong>Budget / Value</strong>
              </td>
              <td style="padding:10px;border-bottom:1px solid #eee;">
                ${escapeHtml(data.budgetRange)}
              </td>
            </tr>

            <tr>
              <td style="padding:10px;border-bottom:1px solid #eee;">
                <strong>Timeline</strong>
              </td>
              <td style="padding:10px;border-bottom:1px solid #eee;">
                ${escapeHtml(data.timeline)}
              </td>
            </tr>

            <tr>
              <td style="padding:10px;border-bottom:1px solid #eee;">
                <strong>Financing</strong>
              </td>
              <td style="padding:10px;border-bottom:1px solid #eee;">
                ${escapeHtml(data.financingStatus)}
              </td>
            </tr>
          </table>

          <div style="margin:24px 0;">
            <a
              href="tel:${phone}"
              style="display:inline-block;background:#171717;color:white;padding:12px 18px;text-decoration:none;margin-right:8px;"
            >
              Call Now
            </a>

            <a
              href="sms:${phone}"
              style="display:inline-block;background:#f0f0ed;color:#171717;padding:12px 18px;text-decoration:none;"
            >
              Send Text
            </a>
          </div>

          <h3>Conversation Transcript</h3>

          <div style="background:#fafafa;padding:16px;">
            ${transcript}
          </div>

        </div>
      </body>
    </html>
  `;
}

export function buildCompassPlainText(
  data: LeadQualification
): string {
  return `
Lead Source: Compass AI Real Estate Concierge

Full Name: ${data.fullName}
Email: ${data.email}
Phone: ${data.phone}

Lead Type: ${data.intent}
Property / Area Interest: ${data.targetPropertyOrArea}
Compass Listing URL: ${data.compassListingUrl || "Not provided"}

Budget / Value: ${data.budgetRange}
Timeline: ${data.timeline}
Financing: ${data.financingStatus}

Notes:
${data.primaryQuestionSummary}

Conversation:
${
  data.chatTranscriptSnippet
    ?.map(
      (message) =>
        `${message.role.toUpperCase()}: ${message.content}`
    )
    .join("\n\n") || "No transcript available."
}
  `.trim();
}
