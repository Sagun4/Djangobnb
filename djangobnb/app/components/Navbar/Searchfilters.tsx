'use client';

import { format } from "date-fns";
import useSearchModal, { hasActiveSearchFilters } from "@/app/hooks/useSearchModal";

const SearchFilters = () => {
    const searchModal = useSearchModal();
    const { country, checkIn, checkOut, guests } = searchModal.query;
    const isFiltered = hasActiveSearchFilters(searchModal.query);

    const locationLabel = country || "Anywhere";
    const dateLabel =
        checkIn && checkOut
            ? `${format(checkIn, "MMM d")} – ${format(checkOut, "MMM d")}`
            : "Any week";
    const guestLabel = guests > 0 ? `${guests} guest${guests > 1 ? "s" : ""}` : "Add guests";

    return (
        <div
            onClick={() => searchModal.open("location")}
            className="h-12 lg:h-[52px] flex items-center justify-between border border-neutral-200 rounded-full bg-white shadow-xs hover:shadow-md transition-all cursor-pointer max-w-full"
        >
            {/* Mobile / Tablet compact pill */}
            <div className="flex lg:hidden items-center gap-2 pl-4 pr-2 min-w-0">
                <div className="truncate text-left">
                    <p className="text-xs font-semibold text-neutral-900 truncate">{locationLabel}</p>
                    <p className="text-[11px] text-neutral-500 truncate">
                        {dateLabel} · {guestLabel}
                    </p>
                </div>
            </div>

            {/* Desktop full interactive search segments */}
            <div className="hidden lg:flex items-center divide-x divide-neutral-200">
                <button
                    type="button"
                    onClick={(e) => {
                        e.stopPropagation();
                        searchModal.open("location");
                    }}
                    className="cursor-pointer h-[52px] px-5 flex flex-col justify-center text-left rounded-l-full hover:bg-neutral-100/80 transition-colors min-w-[150px] max-w-[200px]"
                >
                    <span className="text-[11px] font-bold text-neutral-900 leading-tight">Where</span>
                    <span className={`text-xs truncate mt-0.5 ${country ? "font-semibold text-neutral-900" : "text-neutral-500"}`}>
                        {locationLabel}
                    </span>
                </button>

                <button
                    type="button"
                    onClick={(e) => {
                        e.stopPropagation();
                        searchModal.open("checkin");
                    }}
                    className="cursor-pointer h-[52px] px-5 flex flex-col justify-center text-left hover:bg-neutral-100/80 transition-colors min-w-[140px]"
                >
                    <span className="text-[11px] font-bold text-neutral-900 leading-tight">Dates</span>
                    <span className={`text-xs truncate mt-0.5 ${checkIn && checkOut ? "font-semibold text-neutral-900" : "text-neutral-500"}`}>
                        {dateLabel}
                    </span>
                </button>

                <button
                    type="button"
                    onClick={(e) => {
                        e.stopPropagation();
                        searchModal.open("details");
                    }}
                    className="cursor-pointer h-[52px] px-5 flex flex-col justify-center text-left hover:bg-neutral-100/80 transition-colors min-w-[125px]"
                >
                    <span className="text-[11px] font-bold text-neutral-900 leading-tight">Who</span>
                    <span className={`text-xs truncate mt-0.5 ${guests > 0 ? "font-semibold text-neutral-900" : "text-neutral-500"}`}>
                        {guestLabel}
                    </span>
                </button>
            </div>

            <div className="flex items-center gap-1 pr-1.5 pl-1">
                {isFiltered && (
                    <button
                        type="button"
                        onClick={(e) => {
                            e.stopPropagation();
                            searchModal.resetQuery();
                        }}
                        aria-label="Clear search filters"
                        title="Clear filters"
                        className="p-1.5 rounded-full text-neutral-400 hover:text-neutral-800 hover:bg-neutral-100 transition-colors cursor-pointer"
                    >
                        <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor">
                            <path strokeLinecap="round" strokeLinejoin="round" d="M6 18 18 6M6 6l12 12" />
                        </svg>
                    </button>
                )}

                <button
                    type="button"
                    onClick={(e) => {
                        e.stopPropagation();
                        searchModal.open("location");
                    }}
                    aria-label="Search stays"
                    className="cursor-pointer p-2.5 lg:p-3 bg-gradient-to-r from-[#ff385c] to-[#e61e4d] hover:from-[#e61e4d] hover:to-[#d70466] transition-all rounded-full text-white shadow-xs"
                >
                    <svg
                        viewBox="0 0 32 32"
                        className="w-3.5 h-3.5 block"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth={4}
                        aria-hidden="true"
                    >
                        <path d="M13 24a11 11 0 1 0 0-22 11 11 0 0 0 0 22zm8-3 9 9" />
                    </svg>
                </button>
            </div>
        </div>
    );
};

export default SearchFilters;
