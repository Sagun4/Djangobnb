'use client';

import { useRouter } from "next/navigation";
import useToast, { ToastVariant } from "@/app/hooks/useToast";

const VARIANT_STYLES: Record<ToastVariant, { container: string; icon: React.ReactNode }> = {
    success: {
        container: "bg-neutral-900 text-white border-neutral-800",
        icon: (
            <svg className="w-5 h-5 text-emerald-400 shrink-0 mt-0.5" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" d="M9 12.75 11.25 15 15 9.75M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0Z" />
            </svg>
        ),
    },
    error: {
        container: "bg-red-600 text-white border-red-500",
        icon: (
            <svg className="w-5 h-5 text-white shrink-0 mt-0.5" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v3.75m9-.75a9 9 0 1 1-18 0 9 9 0 0 1 18 0Zm-9 3.75h.008v.008H12v-.008Z" />
            </svg>
        ),
    },
    info: {
        container: "bg-white text-neutral-900 border-neutral-200",
        icon: (
            <svg className="w-5 h-5 text-airbnb shrink-0 mt-0.5" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" d="M8.625 12a.375.375 0 1 1-.75 0 .375.375 0 0 1 .75 0Zm0 0H8.25m4.125 0a.375.375 0 1 1-.75 0 .375.375 0 0 1 .75 0Zm0 0H12m4.125 0a.375.375 0 1 1-.75 0 .375.375 0 0 1 .75 0Zm0 0h-.375M21 12c0 4.556-4.03 8.25-9 8.25a9.764 9.764 0 0 1-2.555-.337A5.972 5.972 0 0 1 5.41 20.97a5.969 5.969 0 0 1-.474-.065 4.48 4.48 0 0 0 .978-2.025c.09-.457-.133-.901-.467-1.226C3.93 16.178 3 14.189 3 12c0-4.556 4.03-8.25 9-8.25s9 3.694 9 8.25Z" />
            </svg>
        ),
    },
};

const ToastContainer = () => {
    const { toasts, removeToast } = useToast();
    const router = useRouter();

    if (toasts.length === 0) return null;

    return (
        <div
            aria-live="polite"
            className="fixed bottom-5 right-4 sm:right-6 z-50 flex flex-col-reverse gap-3 w-[calc(100vw-2rem)] max-w-sm pointer-events-none"
        >
            {toasts.map((toast) => {
                const style = VARIANT_STYLES[toast.variant];
                return (
                    <div
                        key={toast.id}
                        onClick={() => {
                            if (toast.href) {
                                removeToast(toast.id);
                                router.push(toast.href);
                            }
                        }}
                        className={`pointer-events-auto animate-toast-in rounded-2xl border p-4 shadow-xl flex items-start justify-between gap-3 transition-transform ${
                            toast.href ? "cursor-pointer hover:scale-[1.01]" : ""
                        } ${style.container}`}
                    >
                        <div className="flex items-start gap-3 min-w-0">
                            {style.icon}
                            <div className="min-w-0">
                                <p className="font-semibold text-sm leading-snug">{toast.title}</p>
                                {toast.body && (
                                    <p className="text-xs opacity-85 mt-1 line-clamp-2 leading-relaxed">
                                        {toast.body}
                                    </p>
                                )}
                            </div>
                        </div>
                        <button
                            type="button"
                            onClick={(e) => {
                                e.stopPropagation();
                                removeToast(toast.id);
                            }}
                            aria-label="Dismiss notification"
                            className="p-1 rounded-lg opacity-70 hover:opacity-100 transition-opacity cursor-pointer shrink-0"
                        >
                            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor">
                                <path strokeLinecap="round" strokeLinejoin="round" d="M6 18 18 6M6 6l12 12" />
                            </svg>
                        </button>
                    </div>
                );
            })}
        </div>
    );
};

export default ToastContainer;
