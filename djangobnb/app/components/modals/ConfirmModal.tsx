'use client';

import React from "react";
import Modal from "./Modal";
import CustomButton from "../forms/CustomButton";

interface ConfirmModalProps {
    isOpen: boolean;
    onClose: () => void;
    onConfirm: () => void | Promise<void>;
    headerLabel?: string;
    title: string;
    description: string;
    warning?: string;
    confirmLabel?: string;
    cancelLabel?: string;
    isLoading?: boolean;
    variant?: "danger" | "primary";
}

const ConfirmModal: React.FC<ConfirmModalProps> = ({
    isOpen,
    onClose,
    onConfirm,
    headerLabel = "Please confirm",
    title,
    description,
    warning,
    confirmLabel = "Confirm",
    cancelLabel = "Cancel",
    isLoading = false,
    variant = "danger",
}) => {
    const content = (
        <div className="space-y-5">
            <div className="flex items-start gap-4">
                <div
                    className={`w-11 h-11 rounded-full flex items-center justify-center shrink-0 ${
                        variant === "danger" ? "bg-red-50 text-red-600" : "bg-rose-50 text-airbnb"
                    }`}
                >
                    <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" strokeWidth={1.8} stroke="currentColor">
                        <path
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            d="M12 9v3.75m-9.303 3.376c-.866 1.5.217 3.374 1.948 3.374h14.71c1.73 0 2.813-1.874 1.948-3.374L13.949 3.378c-.866-1.5-3.032-1.5-3.898 0L2.697 16.126ZM12 15.75h.007v.008H12v-.008Z"
                        />
                    </svg>
                </div>
                <div className="space-y-1.5">
                    <h3 className="text-base font-semibold text-neutral-900">{title}</h3>
                    <p className="text-sm text-neutral-600 leading-relaxed">{description}</p>
                </div>
            </div>

            {warning && (
                <div className="p-3.5 rounded-xl bg-amber-50 border border-amber-200 text-amber-900 text-sm flex items-start gap-2.5">
                    <svg className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" fill="none" viewBox="0 0 24 24" strokeWidth={1.8} stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v3.75m9-.75a9 9 0 1 1-18 0 9 9 0 0 1 18 0Zm-9 3.75h.008v.008H12v-.008Z" />
                    </svg>
                    <span>{warning}</span>
                </div>
            )}

            <div className="flex flex-col-reverse sm:flex-row gap-3 pt-2">
                <CustomButton
                    label={cancelLabel}
                    variant="outline"
                    disabled={isLoading}
                    onClick={onClose}
                />
                <CustomButton
                    label={isLoading ? "Processing..." : confirmLabel}
                    variant={variant}
                    disabled={isLoading}
                    onClick={onConfirm}
                />
            </div>
        </div>
    );

    return (
        <Modal
            isOpen={isOpen}
            close={onClose}
            label={headerLabel}
            size="sm"
            content={content}
        />
    );
};

export default ConfirmModal;
