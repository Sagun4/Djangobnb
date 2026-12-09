'use client';

import { useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import { addDays, format } from "date-fns";
import { Range } from "react-date-range";
import Modal from "./Modal";
import DatePicker from "../forms/Calendar";
import CustomButton from "../forms/CustomButton";
import useSearchModal, { SearchQuery } from "@/app/hooks/useSearchModal";
import SelectCountry, { SelectCountryValue } from "../forms/SelectCountry";
import useCountries from "@/app/hooks/useCountries";

interface CounterRowProps {
    label: string;
    subtitle: string;
    value: number;
    min?: number;
    max?: number;
    onChange: (next: number) => void;
}

const CounterRow: React.FC<CounterRowProps> = ({
    label,
    subtitle,
    value,
    min = 0,
    max = 20,
    onChange,
}) => (
    <div className="flex items-center justify-between py-4 border-b border-neutral-100 last:border-b-0">
        <div>
            <p className="text-sm font-semibold text-neutral-900">{label}</p>
            <p className="text-xs text-neutral-500 mt-0.5">{subtitle}</p>
        </div>
        <div className="flex items-center gap-3">
            <button
                type="button"
                disabled={value <= min}
                onClick={() => onChange(Math.max(min, value - 1))}
                aria-label={`Decrease ${label}`}
                className="w-9 h-9 rounded-full border border-neutral-300 flex items-center justify-center text-neutral-700 hover:border-neutral-900 disabled:opacity-35 disabled:cursor-not-allowed transition-colors cursor-pointer"
            >
                <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" d="M5 12h14" />
                </svg>
            </button>
            <span className="w-6 text-center text-sm font-semibold text-neutral-900 tabular-nums">
                {value === 0 ? "Any" : value}
            </span>
            <button
                type="button"
                disabled={value >= max}
                onClick={() => onChange(Math.min(max, value + 1))}
                aria-label={`Increase ${label}`}
                className="w-9 h-9 rounded-full border border-neutral-300 flex items-center justify-center text-neutral-700 hover:border-neutral-900 disabled:opacity-35 disabled:cursor-not-allowed transition-colors cursor-pointer"
            >
                <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" d="M12 4.5v15m7.5-7.5h-15" />
                </svg>
            </button>
        </div>
    </div>
);

const SearchModalBody = () => {
    const searchModal = useSearchModal();
    const router = useRouter();
    const pathname = usePathname();
    const { getAll } = useCountries();

    const initialQuery = searchModal.query;

    const [country, setCountry] = useState<SelectCountryValue | null>(() => {
        if (!initialQuery.country) return null;
        const match = getAll().find((c) => c.label.toLowerCase() === initialQuery.country?.toLowerCase());
        return match ?? { label: initialQuery.country, value: "" };
    });
    const [numGuests, setNumGuests] = useState<number>(initialQuery.guests || 0);
    const [numBedrooms, setNumBedrooms] = useState<number>(initialQuery.bedrooms || 0);
    const [numBathrooms, setNumBathrooms] = useState<number>(initialQuery.bathrooms || 0);
    const [hasSelectedDates, setHasSelectedDates] = useState<boolean>(
        Boolean(initialQuery.checkIn && initialQuery.checkOut)
    );
    const [dateRange, setDateRange] = useState<Range>(() =>
        initialQuery.checkIn && initialQuery.checkOut
            ? { startDate: initialQuery.checkIn, endDate: initialQuery.checkOut, key: "selection" }
            : { startDate: new Date(), endDate: addDays(new Date(), 2), key: "selection" }
    );

    const currentTab: "location" | "dates" | "details" =
        searchModal.step === "checkin" || searchModal.step === "checkout"
            ? "dates"
            : searchModal.step === "details"
            ? "details"
            : "location";

    const closeAndSearch = () => {
        let validStart: Date | undefined = undefined;
        let validEnd: Date | undefined = undefined;

        if (hasSelectedDates && dateRange.startDate && dateRange.endDate) {
            validStart = dateRange.startDate;
            validEnd =
                dateRange.endDate > dateRange.startDate
                    ? dateRange.endDate
                    : addDays(dateRange.startDate, 1);
        }

        const newSearchQuery: SearchQuery = {
            country: country?.label || "",
            checkIn: validStart,
            checkOut: validEnd,
            guests: numGuests,
            bedrooms: numBedrooms,
            bathrooms: numBathrooms,
            category: searchModal.query.category || "",
        };

        searchModal.setQuery(newSearchQuery);
        searchModal.close();

        if (pathname !== "/") {
            router.push("/");
        }
    };

    const handleClearAll = () => {
        setCountry(null);
        setNumGuests(0);
        setNumBedrooms(0);
        setNumBathrooms(0);
        setHasSelectedDates(false);
        searchModal.resetQuery();
    };

    const handleDateChange = (selection: Range) => {
        setHasSelectedDates(true);
        setDateRange(selection);
    };

    return (
        <div className="space-y-5">
            <div className="grid grid-cols-3 gap-1 p-1 rounded-xl bg-neutral-100 border border-neutral-200/80">
                <button
                    type="button"
                    onClick={() => searchModal.open("location")}
                    className={`py-2 px-3 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                        currentTab === "location"
                            ? "bg-white text-neutral-900 shadow-xs"
                            : "text-neutral-600 hover:text-neutral-900"
                    }`}
                >
                    Where
                </button>
                <button
                    type="button"
                    onClick={() => searchModal.open("checkin")}
                    className={`py-2 px-3 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                        currentTab === "dates"
                            ? "bg-white text-neutral-900 shadow-xs"
                            : "text-neutral-600 hover:text-neutral-900"
                    }`}
                >
                    Dates
                </button>
                <button
                    type="button"
                    onClick={() => searchModal.open("details")}
                    className={`py-2 px-3 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                        currentTab === "details"
                            ? "bg-white text-neutral-900 shadow-xs"
                            : "text-neutral-600 hover:text-neutral-900"
                    }`}
                >
                    Guests &amp; rooms
                </button>
            </div>

            {currentTab === "location" && (
                <div className="space-y-3 pb-28">
                    <div>
                        <h3 className="text-lg font-bold text-neutral-900">Where do you want to go?</h3>
                        <p className="text-sm text-neutral-500 mt-0.5">Choose a country or leave blank to explore anywhere.</p>
                    </div>
                    <SelectCountry value={country} onChange={setCountry} />
                </div>
            )}

            {currentTab === "dates" && (
                <div className="space-y-3">
                    <div className="flex items-center justify-between gap-2">
                        <div>
                            <h3 className="text-lg font-bold text-neutral-900">When are you traveling?</h3>
                            <p className="text-sm text-neutral-500 mt-0.5">
                                {hasSelectedDates && dateRange.startDate && dateRange.endDate
                                    ? `${format(dateRange.startDate, "MMM d, yyyy")} – ${format(dateRange.endDate, "MMM d, yyyy")}`
                                    : "Optional: pick check-in and check-out dates"}
                            </p>
                        </div>
                        {hasSelectedDates && (
                            <button
                                type="button"
                                onClick={() => setHasSelectedDates(false)}
                                className="text-xs font-semibold text-neutral-600 hover:text-airbnb underline cursor-pointer"
                            >
                                Clear dates
                            </button>
                        )}
                    </div>

                    <DatePicker
                        value={dateRange}
                        onChange={(value) => handleDateChange(value.selection)}
                    />
                </div>
            )}

            {currentTab === "details" && (
                <div>
                    <h3 className="text-lg font-bold text-neutral-900">Guests &amp; rooms</h3>
                    <p className="text-sm text-neutral-500 mt-0.5 mb-2">Filter stays by minimum capacity.</p>

                    <div className="divide-y divide-neutral-100">
                        <CounterRow
                            label="Guests"
                            subtitle="Minimum travelers accommodated"
                            value={numGuests}
                            onChange={setNumGuests}
                        />
                        <CounterRow
                            label="Bedrooms"
                            subtitle="Minimum number of bedrooms"
                            value={numBedrooms}
                            onChange={setNumBedrooms}
                        />
                        <CounterRow
                            label="Bathrooms"
                            subtitle="Minimum number of bathrooms"
                            value={numBathrooms}
                            onChange={setNumBathrooms}
                        />
                    </div>
                </div>
            )}

            <div className="pt-4 border-t border-neutral-200 flex items-center justify-between gap-3">
                <button
                    type="button"
                    onClick={handleClearAll}
                    className="text-sm font-semibold text-neutral-600 hover:text-neutral-900 underline underline-offset-2 px-2 py-2 cursor-pointer"
                >
                    Clear all
                </button>

                <div className="flex items-center gap-2.5 flex-1 justify-end max-w-xs">
                    {currentTab !== "details" && (
                        <CustomButton
                            variant="outline"
                            label="Next"
                            onClick={() =>
                                searchModal.open(currentTab === "location" ? "checkin" : "details")
                            }
                        />
                    )}
                    <CustomButton label="Search" onClick={closeAndSearch} />
                </div>
            </div>
        </div>
    );
};

const SearchModal = () => {
    const searchModal = useSearchModal();

    return (
        <Modal
            label="Search stays"
            content={searchModal.isOpen ? <SearchModalBody /> : <></>}
            close={searchModal.close}
            isOpen={searchModal.isOpen}
            size="md"
        />
    );
};

export default SearchModal;
