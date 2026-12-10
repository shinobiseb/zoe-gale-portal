"use client";

import { ExternalLink, CheckCircle2 } from "lucide-react";

export function BookingConfirmation({ bookingUrl }: { bookingUrl: string }) {
  return (
    <section className="flex flex-1 flex-col p-6 sm:p-8">
      <div className="mx-auto my-auto w-full max-w-md text-center">
        <CheckCircle2 className="mx-auto h-9 w-9" strokeWidth={1.3} />
        <p className="mt-5 text-[9px] uppercase tracking-[.2em] text-neutral-500">Your details have been sent</p>
        <h2 className="serif mt-3 text-3xl">Let's find a time.</h2>
        <p className="mt-3 text-sm leading-6 text-neutral-600">Your information has been shared with the agent. Choose a convenient time below to continue.</p>
        <div className="mt-7 overflow-hidden border border-neutral-200">
          <iframe title="Schedule a consultation" src={bookingUrl} className="h-[470px] w-full" />
        </div>
        <a href={bookingUrl} target="_blank" rel="noopener noreferrer" className="primary-btn mt-4 inline-flex items-center gap-2 text-xs">Open scheduler <ExternalLink size={13} /></a>
      </div>
    </section>
  );
}
