import { create } from "zustand";

export interface EditableProperty {
    id: string;
    title: string;
    description: string;
    category: string;
    price_per_night: number | string;
    bedrooms: number;
    bathrooms: number;
    guests: number;
    country: string;
    country_code: string;
    image_url?: string | null;
}

interface AddPropertyModalStore {
    isOpen: boolean;
    editingProperty: EditableProperty | null;
    mutationVersion: number;
    onOpen: () => void;
    openEdit: (property: EditableProperty) => void;
    onClose: () => void;
    notifyMutation: () => void;
}

const useAddPropertyModal = create<AddPropertyModalStore>((set) => ({
    isOpen: false,
    editingProperty: null,
    mutationVersion: 0,
    onOpen: () => set({ isOpen: true, editingProperty: null }),
    openEdit: (property) => set({ isOpen: true, editingProperty: property }),
    onClose: () => set({ isOpen: false, editingProperty: null }),
    notifyMutation: () => set((state) => ({ mutationVersion: state.mutationVersion + 1 })),
}));

export default useAddPropertyModal;
