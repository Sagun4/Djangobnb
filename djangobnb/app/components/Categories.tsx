'use client';

import { useRef } from "react";
import useSearchModal from "@/app/hooks/useSearchModal";
import { FILTER_CATEGORIES } from "@/app/lib/categories";

export default function Categories() {
    const searchModal = useSearchModal();
    const scrollRef = useRef<HTMLDivElement>(null);
    const activeKey = searchModal.query.category || "all";

    const selectCategory = (catKey: string) => {
        const nextCategory = catKey === "all" ? "" : catKey;
        searchModal.setQuery({
            ...searchModal.query,
            category: nextCategory,
        });
    };

    const scrollByAmount = (delta: number) => {
        scrollRef.current?.scrollBy({ left: delta, behavior: "smooth" });
    };

    return (
        <section className="w-full border-b border-neutral-200/80 bg-white sticky top-20 z-20">
            <div className="relative max-w-[1500px] mx-auto px-4 sm:px-6 flex items-center">
                <button
                    type="button"
                    onClick={() => scrollByAmount(-260)}
                    aria-label="Scroll categories left"
                    className="hidden md:flex items-center justify-center w-8 h-8 rounded-full border border-neutral-300 bg-white shadow-xs hover:shadow-md text-neutral-700 hover:scale-105 transition-all mr-2 shrink-0 cursor-pointer"
                >
                    <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" strokeWidth={2.2} stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" d="M15.75 19.5 8.25 12l7.5-7.5" />
                    </svg>
                </button>

                <div
                    ref={scrollRef}
                    className="flex items-center justify-between overflow-x-auto no-scrollbar pt-3.5 pb-1 gap-6 sm:gap-8 flex-1"
                >
                    {FILTER_CATEGORIES.map((cat) => {
                        const isActive = cat.key === activeKey;
                        return (
                            <button
                                key={cat.key}
                                onClick={() => selectCategory(cat.key)}
                                type="button"
                                className={`group flex shrink-0 flex-col items-center gap-1.5 border-b-2 pb-2.5 text-xs font-semibold transition-all duration-200 cursor-pointer ${
                                    isActive
                                        ? "border-neutral-900 text-neutral-900"
                                        : "border-transparent text-neutral-500 hover:border-neutral-300 hover:text-neutral-900"
                                }`}
                            >
                                <span
                                    className={`transition-colors ${
                                        isActive
                                            ? "text-airbnb"
                                            : "text-neutral-500 group-hover:text-neutral-900"
                                    }`}
                                >
                                    {cat.icon}
                                </span>
                                <span className="whitespace-nowrap">{cat.label}</span>
                            </button>
                        );
                    })}
                </div>

                <button
                    type="button"
                    onClick={() => scrollByAmount(260)}
                    aria-label="Scroll categories right"
                    className="hidden md:flex items-center justify-center w-8 h-8 rounded-full border border-neutral-300 bg-white shadow-xs hover:shadow-md text-neutral-700 hover:scale-105 transition-all ml-2 shrink-0 cursor-pointer"
                >
                    <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" strokeWidth={2.2} stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" d="m8.25 4.5 7.5 7.5-7.5 7.5" />
                    </svg>
                </button>
            </div>
        </section>
    );
}
