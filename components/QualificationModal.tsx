
"use client";

import { useState } from "react";
import type { LeadQualification } from "@/lib/schemas/lead";

type QualificationValues = Partial<LeadQualification> & {
  compassListingUrl?: string;
};

type QualificationModalProps = {
  onClose: () => void;
  onSubmit: (data: Record<string, unknown>) => Promise<void>;
  initialValues?: QualificationValues;
  embedded?: boolean;
};

const defaultValues: QualificationValues = {
  fullName: "",
  email: "",
  phone: "",
  intent: "Buy",
  targetPropertyOrArea: "",
  budgetRange: "",
  timeline: "1-3 Months",
  financingStatus: "Need Lender Intro",
  primaryQuestionSummary: "Prospect requested a consultation.",
  compassListingUrl: "",
};

export function QualificationModal({
  onClose,
  onSubmit,
  initialValues = {},
  embedded = false,
}: QualificationModalProps) {
  const [values, setValues] = useState<QualificationValues>({
    ...defaultValues,
    ...initialValues,
  });

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  function updateField(
    field: keyof QualificationValues,
    value: string
  ) {
    setValues((current) => ({
      ...current,
      [field]: value,
    }));
  }

  async function handleSubmit(
    event: React.FormEvent<HTMLFormElement>
  ) {
    event.preventDefault();
    setError("");
    setSubmitting(true);

    try {
      await onSubmit({
        ...values,
        compassListingUrl:
          values.compassListingUrl?.trim() || undefined,
      });
    } catch (submissionError) {
      setError(
        submissionError instanceof Error
          ? submissionError.message
          : "Unable to submit your information. Please try again."
      );
    } finally {
      setSubmitting(false);
    }
  }

  const hasListingUrl = Boolean(values.compassListingUrl?.trim());

  return (
    <div className={embedded ? "w-full" : "w-full"}>
      {!embedded && (
        <div className="mb-6 flex items-start justify-between">
          <div>
            <p className="text-[10px] uppercase tracking-[.2em] text-neutral-500">
              Next step
            </p>
            <h2 className="mt-2 text-xl font-medium">
              Connect with Zoe Gale
            </h2>
            <p className="mt-2 text-sm text-neutral-500">
              Share a few details so Zoe can follow up with you.
            </p>
          </div>

          <button
            type="button"
            onClick={onClose}
            disabled={submitting}
            aria-label="Close form"
            className="text-xl text-neutral-500 disabled:opacity-40"
          >
            ×
          </button>
        </div>
      )}

      {hasListingUrl && (
        <div className="mb-5 border border-neutral-200 bg-[#f7f7f5] p-3">
          <p className="mb-2 text-[9px] uppercase tracking-[.15em] text-neutral-500">
            Property of interest
          </p>

          <a
            href={values.compassListingUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="break-all text-xs underline underline-offset-4"
          >
            {values.compassListingUrl}
          </a>

          <p className="mt-2 text-[10px] text-neutral-500">
            This listing link will be included with your inquiry.
          </p>
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label className="mb-1 block text-xs font-medium">
            Full name
          </label>
          <input
            required
            minLength={2}
            maxLength={100}
            value={values.fullName || ""}
            onChange={(event) =>
              updateField("fullName", event.target.value)
            }
            autoComplete="name"
            className="w-full border border-neutral-300 p-3 text-sm outline-none focus:border-neutral-800"
            placeholder="Your full name"
          />
        </div>

        <div>
          <label className="mb-1 block text-xs font-medium">
            Email
          </label>
          <input
            required
            type="email"
            value={values.email || ""}
            onChange={(event) =>
              updateField("email", event.target.value)
            }
            autoComplete="email"
            className="w-full border border-neutral-300 p-3 text-sm outline-none focus:border-neutral-800"
            placeholder="you@example.com"
          />
        </div>

        <div>
          <label className="mb-1 block text-xs font-medium">
            Phone
          </label>
          <input
            required
            type="tel"
            minLength={7}
            maxLength={25}
            value={values.phone || ""}
            onChange={(event) =>
              updateField("phone", event.target.value)
            }
            autoComplete="tel"
            className="w-full border border-neutral-300 p-3 text-sm outline-none focus:border-neutral-800"
            placeholder="Your phone number"
          />
        </div>

        <div>
          <label className="mb-1 block text-xs font-medium">
            I'm interested in
          </label>
          <select
            value={values.intent || "Buy"}
            onChange={(event) =>
              updateField("intent", event.target.value)
            }
            className="w-full border border-neutral-300 bg-white p-3 text-sm"
          >
            <option value="Buy">Buying a property</option>
            <option value="Sell">Selling a property</option>
            <option value="Both">Buying and selling</option>
            <option value="Rent/Other">Renting / Other</option>
          </select>
        </div>

        <div>
          <label className="mb-1 block text-xs font-medium">
            Property or area of interest
          </label>
          <input
            required
            minLength={2}
            maxLength={200}
            value={values.targetPropertyOrArea || ""}
            onChange={(event) =>
              updateField("targetPropertyOrArea", event.target.value)
            }
            className="w-full border border-neutral-300 p-3 text-sm"
            placeholder="Neighborhood, address, or property"
          />
        </div>

        <div>
          <label className="mb-1 block text-xs font-medium">
            Budget or estimated home value
          </label>
          <input
            required
            value={values.budgetRange || ""}
            onChange={(event) =>
              updateField("budgetRange", event.target.value)
            }
            className="w-full border border-neutral-300 p-3 text-sm"
            placeholder="e.g. $1M–$1.5M"
          />
        </div>

        <div>
          <label className="mb-1 block text-xs font-medium">
            Timeline
          </label>
          <select
            value={values.timeline || "1-3 Months"}
            onChange={(event) =>
              updateField("timeline", event.target.value)
            }
            className="w-full border border-neutral-300 bg-white p-3 text-sm"
          >
            <option value="Immediately (0-30 days)">
              Immediately (0-30 days)
            </option>
            <option value="1-3 Months">1-3 Months</option>
            <option value="3-6 Months">3-6 Months</option>
            <option value="6+ Months / Just Browsing">
              6+ Months / Just Browsing
            </option>
          </select>
        </div>

        <div>
          <label className="mb-1 block text-xs font-medium">
            Financing status
          </label>
          <select
            value={values.financingStatus || "Need Lender Intro"}
            onChange={(event) =>
              updateField("financingStatus", event.target.value)
            }
            className="w-full border border-neutral-300 bg-white p-3 text-sm"
          >
            <option value="Pre-Approved">Pre-Approved</option>
            <option value="Cash Buyer">Cash Buyer</option>
            <option value="Need Lender Intro">
              Need Lender Intro
            </option>
            <option value="Not Applicable (Seller)">
              Not Applicable (Seller)
            </option>
          </select>
        </div>

        <div>
          <label className="mb-1 block text-xs font-medium">
            What would you like Zoe to know?
          </label>
          <textarea
            required
            minLength={5}
            maxLength={1000}
            rows={3}
            value={values.primaryQuestionSummary || ""}
            onChange={(event) =>
              updateField("primaryQuestionSummary", event.target.value)
            }
            className="w-full resize-y border border-neutral-300 p-3 text-sm"
            placeholder="Tell Zoe what you'd like to discuss..."
          />
        </div>

        {error && (
          <p
            role="alert"
            className="border border-red-200 bg-red-50 p-3 text-sm text-red-700"
          >
            {error}
          </p>
        )}

        <button
          type="submit"
          disabled={submitting}
          className="w-full bg-[#171717] px-5 py-4 text-sm text-white transition-colors hover:bg-neutral-700 disabled:opacity-50"
        >
          {submitting ? "Submitting..." : "Submit inquiry"}
        </button>

        <p className="text-center text-[10px] text-neutral-400">
          Your information will be sent to Zoe Gale for follow-up.
        </p>
      </form>
    </div>
  );
}
