import { ChatInterface } from "@/components/ChatInterface";
import { ListingContextBanner } from "@/components/ListingContextBanner";
import { getListingById } from "@/lib/knowledge-base";

type Props = { searchParams: Promise<{ listing?: string; intent?: string }> };

export default async function Home({ searchParams }: Props) {
  const params = await searchParams;
  const listing = getListingById(params.listing);
  const selling = params.intent?.toLowerCase() === "sell";

  return (
    <main className="app-shell flex flex-col bg-white">
      <header className="mx-auto flex w-full max-w-6xl items-center justify-between px-5 py-5 md:px-10">
        <a href="/" className="text-[19px] font-semibold tracking-[.22em]">COMPASS</a>
        <span className="hidden text-[10px] uppercase tracking-[.2em] text-neutral-500 sm:block">A more considered real estate experience</span>
        <a href="#conversation" className="text-xs underline underline-offset-4">Begin a conversation</a>
      </header>
      <div className="mx-auto flex w-full max-w-6xl flex-1 flex-col px-4 pb-5 md:px-10">
        <section className="grid flex-1 gap-8 border-t border-neutral-200 pt-8 lg:grid-cols-[.9fr_1.1fr] lg:gap-14 lg:pt-12">
          <div className="flex flex-col justify-center pb-2">
            <p className="mb-5 text-[10px] uppercase tracking-[.24em] text-neutral-500">Personal real estate concierge</p>
            <h1 className="serif max-w-xl text-5xl leading-[1.06] tracking-[-.04em] md:text-6xl">
              A better move<br />starts with a<br /><em>conversation.</em>
            </h1>
            <p className="mt-6 max-w-md text-sm leading-7 text-neutral-600">
              Get thoughtful answers, explore available properties, and connect with an experienced real estate professional when the time is right.
            </p>
            <div className="mt-8 flex items-center gap-3 text-[10px] uppercase tracking-[.16em] text-neutral-500">
              <span className="h-px w-9 bg-neutral-400" /> Buy · Sell · Discover
            </div>
            <div className="mt-12 hidden border-t border-neutral-200 pt-5 text-xs text-neutral-500 sm:block">
              Private guidance, informed by verified listing details.
            </div>
          </div>
          <div id="conversation" className="min-h-[620px] lg:min-h-[680px]">
            <div className="flex h-full min-h-[620px] flex-col border border-neutral-200 bg-white shadow-[0_14px_55px_rgba(0,0,0,.045)]">
              {listing && <ListingContextBanner listing={listing} />}
              <ChatInterface listing={listing} selling={selling} />
            </div>
          </div>
        </section>
        <footer className="mt-8 flex flex-col justify-between gap-2 border-t border-neutral-200 pt-4 text-[10px] tracking-[.08em] text-neutral-500 sm:flex-row">
          <span>REAL ESTATE CONCIERGE</span>
          <span>Information is introductory and subject to agent confirmation.</span>
        </footer>
      </div>
    </main>
  );
}
