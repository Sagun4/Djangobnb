import { create } from "zustand";

export type SearchQuery = {
    country: string | undefined;
    checkIn: Date | undefined;
    checkOut: Date | undefined;
    guests: number;
    bathrooms: number;
    bedrooms: number;
    category: string;
};

export const EMPTY_SEARCH_QUERY: SearchQuery = {
    country: '',
    checkIn: undefined,
    checkOut: undefined,
    guests: 0,
    bedrooms: 0,
    bathrooms: 0,
    category: '',
};

export function hasActiveSearchFilters(query: SearchQuery): boolean {
    return Boolean(
        query.country ||
        query.checkIn ||
        query.checkOut ||
        query.guests > 0 ||
        query.bedrooms > 0 ||
        query.bathrooms > 0 ||
        query.category
    );
}

interface SearchModalStore {
    isOpen: boolean;
    step: string;
    open: (step: string) => void;
    close: () => void;
    query: SearchQuery;
    setQuery: (query: SearchQuery) => void;
    resetQuery: () => void;
}

const useSearchModal = create<SearchModalStore>((set) => ({
    isOpen: false,
    step: '',
    open: (step) => set({ isOpen: true, step }),
    close: () => set({ isOpen: false }),
    setQuery: (query: SearchQuery) => set({ query }),
    resetQuery: () => set({ query: { ...EMPTY_SEARCH_QUERY } }),
    query: { ...EMPTY_SEARCH_QUERY },
}));

export default useSearchModal;
