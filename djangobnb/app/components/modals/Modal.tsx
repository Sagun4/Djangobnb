'use client';

import { useCallback, useEffect, useState } from "react";

interface ModalProps {
    label: string;
    close: () => void;
    content: React.ReactElement;
    isOpen: boolean;
    size?: "sm" | "md" | "lg";
}

const SIZE_CLASSES: Record<NonNullable<ModalProps["size"]>, string> = {
    sm: "max-w-md",
    md: "max-w-xl",
    lg: "max-w-2xl",
};

const Modal: React.FC<ModalProps> = ({
    label,
    content,
    isOpen,
    close,
    size = "md",
}) => {
    const [isClosing, setIsClosing] = useState(false);

    const handleClose = useCallback(() => {
        setIsClosing(true);
        setTimeout(() => {
            setIsClosing(false);
            close();
        }, 180);
    }, [close]);

    useEffect(() => {
        if (!isOpen) return;

        const prevOverflow = document.body.style.overflow;
        document.body.style.overflow = "hidden";

        const onKeyDown = (e: KeyboardEvent) => {
            if (e.key === "Escape") {
                handleClose();
            }
        };
        window.addEventListener("keydown", onKeyDown);

        return () => {
            document.body.style.overflow = prevOverflow;
            window.removeEventListener("keydown", onKeyDown);
        };
    }, [isOpen, handleClose]);

    if (!isOpen) {
        return null;
    }

    return (
        <div
            role="dialog"
            aria-modal="true"
            aria-label={label}
            onClick={handleClose}
            className={`fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/55 backdrop-blur-[2px] transition-opacity duration-200 ${
                isClosing ? "opacity-0" : "opacity-100 animate-fade-in"
            }`}
        >
            <div
                onClick={(e) => e.stopPropagation()}
                className={`relative w-full ${SIZE_CLASSES[size]} transition-all duration-200 ${
                    isClosing ? "translate-y-4 opacity-0 scale-95" : "animate-modal-in"
                }`}
            >
                <div className="w-full max-h-[90vh] rounded-2xl relative flex flex-col bg-white shadow-2xl border border-neutral-200/80 overflow-hidden">
                    <header className="h-16 shrink-0 flex items-center px-6 justify-center relative border-b border-neutral-200">
                        <button
                            type="button"
                            onClick={handleClose}
                            aria-label="Close modal"
                            className="p-2 absolute left-4 hover:bg-neutral-100 rounded-full transition-colors cursor-pointer text-neutral-700"
                        >
                            <svg fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" className="w-5 h-5">
                                <path strokeLinecap="round" strokeLinejoin="round" d="M6 18 18 6M6 6l12 12" />
                            </svg>
                        </button>

                        <h2 className="text-base font-bold text-neutral-900 tracking-tight">{label}</h2>
                    </header>

                    <section className="p-6 overflow-y-auto">
                        {content}
                    </section>
                </div>
            </div>
        </div>
    );
};

export default Modal;
