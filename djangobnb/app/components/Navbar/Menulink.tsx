'use client';

import React from "react";

interface MenuLinkProps {
    label: string;
    onClick: () => void;
    icon?: React.ReactNode;
    bold?: boolean;
    danger?: boolean;
}

const MenuLink: React.FC<MenuLinkProps> = ({
    label,
    onClick,
    icon,
    bold = false,
    danger = false,
}) => {
    return (
        <button
            type="button"
            onClick={onClick}
            className={`w-full text-left px-4 py-2.5 text-sm flex items-center gap-3 hover:bg-neutral-100 transition-colors cursor-pointer ${
                bold ? "font-semibold" : "font-medium"
            } ${danger ? "text-red-600 hover:bg-red-50" : "text-neutral-700"}`}
        >
            {icon && <span className="shrink-0 opacity-75">{icon}</span>}
            <span>{label}</span>
        </button>
    );
};

export default MenuLink;
