import { create } from "zustand";

export type ToastVariant = "success" | "error" | "info";

export interface ToastMessage {
    id: string;
    variant: ToastVariant;
    title: string;
    body?: string;
    href?: string;
}

interface ToastStore {
    toasts: ToastMessage[];
    addToast: (toast: Omit<ToastMessage, "id">, durationMs?: number) => void;
    removeToast: (id: string) => void;
}

const useToast = create<ToastStore>((set) => ({
    toasts: [],
    addToast: (toast, durationMs = 4500) => {
        const id = `${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
        set((state) => ({
            toasts: [...state.toasts.slice(-3), { ...toast, id }],
        }));

        if (durationMs > 0) {
            setTimeout(() => {
                set((state) => ({
                    toasts: state.toasts.filter((t) => t.id !== id),
                }));
            }, durationMs);
        }
    },
    removeToast: (id) =>
        set((state) => ({
            toasts: state.toasts.filter((t) => t.id !== id),
        })),
}));

export default useToast;
