'use client';

import React from "react";

interface CustomButtonProps {
    label: string;
    className?: string;
    onClick?: () => void;
    type?: "button" | "submit" | "reset";
    disabled?: boolean;
    variant?: "primary" | "secondary" | "outline" | "danger";
}

const VARIANT_CLASSES: Record<NonNullable<CustomButtonProps["variant"]>, string> = {
    primary:
        "bg-gradient-to-r from-[#ff385c] to-[#e61e4d] hover:from-[#e61e4d] hover:to-[#d70466] text-white shadow-sm hover:shadow-md",
    secondary:
        "bg-neutral-900 hover:bg-neutral-800 text-white shadow-sm",
    outline:
        "bg-white hover:bg-neutral-50 text-neutral-900 border border-neutral-300",
    danger:
        "bg-red-600 hover:bg-red-700 text-white shadow-sm",
};

const CustomButton: React.FC<CustomButtonProps> = ({
    label,
    className = "",
    onClick,
    type = "button",
    disabled = false,
    variant = "primary",
}) => {
    return (
        <button
            type={type}
            disabled={disabled}
            onClick={onClick}
            className={`w-full py-3.5 px-5 font-semibold text-sm rounded-xl transition-all duration-200 cursor-pointer active:scale-[0.99] disabled:opacity-55 disabled:cursor-not-allowed disabled:active:scale-100 ${VARIANT_CLASSES[variant]} ${className}`}
        >
            {label}
        </button>
    );
};

export default CustomButton;
