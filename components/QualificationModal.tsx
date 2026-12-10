"use client";

import { useState } from "react";
import { X } from "lucide-react";

type Values = {
  fullName: string; email: string; phone: string; intent: string;
  targetPropertyOrArea: string; budgetRange: string; timeline: string;
  financingStatus: string; primaryQuestionSummary: string;
};

const initial: Values = {
  fullName: "", email: "", phone: "", intent: "Buy", targetPropertyOrArea: "",
  budgetRange: "", timeline: "1-3 Months", financingStatus: "Need Lender Intro",
  primaryQuestionSummary: "Prospect requested a consultation."
};

export function QualificationModal({
  onClose, onSubmit, initialValues
}: {
  onClose: () => void;
  onSubmit: (values: Values) => Promise<void>;
  initialValues?: Partial<Values>;
}) {
  const [values, setValues] = useState<Values>({ ...initial, ...initialValues });
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  function update<K extends keyof Values>(key: K, value: Values[K]) {
    setValues((current) => ({ ...current, [key]: value }));
  }

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    setError("");
    setBusy(true);
    try { await onSubmit(values); }
    catch (err) { setError(err instanceof Error ? err.message : "Something went wrong."); }
    finally { setBusy(false); }
  }

  const field = (label: string, key: keyof Values, type = "text", placeholder = "") => (
    <label className="block">
      <span className="mb-1.5 block text-[10px] uppercase tracking-[.12em] text-neutral-600">{label}</span>
      <input required type={type} value={values[key]} placeholder={placeholder} onChange={(e) => update(key, e.target.value)} className="field text-sm" />
    </label>
  );
  const select = (label: string, key: keyof Values, options: string[]) => (
    <label className="block">
      <span className="mb-1.5 block text-[10px] uppercase tracking-[.12em] text-neutral-600">{label}</span>
      <select value={values[key]} onChange={(e) => update(key, e.target.value)} className="field text-sm">{options.map((option) => <option key={option}>{option}</option>)}</select>
    </label>
  );

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/45 p-0 sm:items-center sm:p-5" role="dialog" aria-modal="true" aria-labelledby="qual-title">
      <div className="max-h-[92dvh] w-full max-w-xl overflow-y-auto bg-white p-5 sm:p-8">
        <div className="mb-6 flex items-start justify-between">
          <div><p className="text-[9px] uppercase tracking-[.2em] text-neutral-500">The next step</p><h2 id="qual-title" className="serif mt-2 text-3xl">Let's make it personal.</h2><p className="mt-2 text-xs leading-5 text-neutral-500">Share a few details so the agent can make your conversation useful.</p></div>
          <button onClick={onClose} aria-label="Close form" className="p-2"><X size={18} /></button>
        </div>
        <form onSubmit={submit} className="grid gap-4 sm:grid-cols-2">
          {field("Full name", "fullName", "text", "Your name")}
          {field("Email", "email", "email", "you@example.com")}
          {field("Phone", "phone", "tel", "(555) 555-5555")}
          {select("I'm looking to", "intent", ["Buy", "Sell", "Both", "Rent/Other"])}
          <div className="sm:col-span-2">{field("Property or target area", "targetPropertyOrArea", "text", "Neighborhood, address, or listing")}</div>
          {field("Budget / estimated home value", "budgetRange", "text", "e.g. $1.5M–$2M")}
          {select("Timeline", "timeline", ["Immediately (0-30 days)", "1-3 Months", "3-6 Months", "6+ Months / Just Browsing"])}
          <div className="sm:col-span-2">{select("Financing status", "financingStatus", ["Pre-Approved", "Cash Buyer", "Need Lender Intro", "Not Applicable (Seller)"])}</div>
          {error && <p className="sm:col-span-2 text-xs text-red-700">{error}</p>}
          <div className="mt-2 flex flex-col-reverse gap-2 sm:col-span-2 sm:flex-row sm:justify-end">
            <button type="button" onClick={onClose} className="secondary-btn text-xs">Not now</button>
            <button disabled={busy} className="primary-btn text-xs disabled:opacity-50">{busy ? "Sending…" : "Continue to booking"}</button>
          </div>
        </form>
      </div>
    </div>
  );
}
