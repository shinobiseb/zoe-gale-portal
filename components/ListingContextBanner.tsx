import type { Listing } from "@/lib/schemas/lead";

export function ListingContextBanner({ listing }: { listing: Listing }) {
  return (
    <div className="border-b border-neutral-200 bg-[#f6f6f4] px-5 py-4">
      <div className="flex items-start justify-between gap-4">
        <div>
          <p className="text-[9px] uppercase tracking-[.2em] text-neutral-500">Your selected property</p>
          <p className="mt-1 text-sm font-medium">{listing.address}</p>
          <p className="mt-1 text-xs text-neutral-500">{listing.neighborhood} · {listing.propertyType} · {listing.status}</p>
        </div>
        <p className="whitespace-nowrap text-sm">${listing.price.toLocaleString("en-US")}</p>
      </div>
    </div>
  );
}
