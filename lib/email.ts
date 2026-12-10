import type { LeadQualification } from "@/lib/schemas/lead";

function escapeHtml(value: string) {
  return value.replace(/[&<>"']/g, (char) => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
  })[char] ?? char);
}

export function buildAgentBrief(data: LeadQualification) {
  const rows = [
    ["Intent", data.intent], ["Property / Area", data.targetPropertyOrArea],
    ["Budget / Value", data.budgetRange], ["Timeline", data.timeline],
    ["Financing", data.financingStatus], ["Email", data.email], ["Phone", data.phone]
  ];
  const table = rows.map(([key, value]) =>
    `<tr><th style="text-align:left;padding:10px;border-bottom:1px solid #eee">${key}</th><td style="padding:10px;border-bottom:1px solid #eee">${escapeHtml(value)}</td></tr>`
  ).join("");
  const transcript = (data.chatTranscriptSnippet ?? []).map((m) =>
    `<p><strong>${m.role === "user" ? "Prospect" : "Concierge"}:</strong> ${escapeHtml(m.content)}</p>`
  ).join("");
  return `<!doctype html><html><body style="font-family:Arial,sans-serif;color:#171717">
    <h1 style="font-size:22px">New qualified lead</h1>
    <div style="background:#f4f4f2;padding:18px;border-left:3px solid #171717;margin:20px 0">
      <h2 style="font-size:16px;margin-top:0">Questions Already Answered by AI</h2>
      <p>${escapeHtml(data.primaryQuestionSummary)}</p>
    </div>
    <h2 style="font-size:16px">Lead details</h2><table style="border-collapse:collapse;width:100%">${table}</table>
    <p><a href="tel:${encodeURIComponent(data.phone)}">Call Now</a> · <a href="sms:${encodeURIComponent(data.phone)}">Send Text</a></p>
    <h2 style="font-size:16px">Conversation</h2>${transcript || "<p>No transcript supplied.</p>"}
  </body></html>`;
}

export function buildCompassPlainText(data: LeadQualification) {
  return [
    "Lead Source: Instagram AI Intake Portal",
    `Full Name: ${data.fullName}`,
    `Email: ${data.email}`,
    `Phone: ${data.phone}`,
    `Lead Type: ${data.intent}`,
    `Property / Area Interest: ${data.targetPropertyOrArea}`,
    `Budget / Value: ${data.budgetRange}`,
    `Timeline: ${data.timeline}`,
    `Financing: ${data.financingStatus}`,
    `Notes: ${data.primaryQuestionSummary}`
  ].join("\n");
}
