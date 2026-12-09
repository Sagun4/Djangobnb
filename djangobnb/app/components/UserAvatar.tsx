import React from "react";
import Image from "next/image";
import { formatImageUrl } from "@/app/services/apiService";

interface UserAvatarProps {
    avatarUrl?: string | null;
    name?: string | null;
    sizeClass?: string;
    textClass?: string;
    isGuest?: boolean;
}

const getAvatarColor = (name: string) => {
    const colors = [
        "bg-rose-500",
        "bg-emerald-600",
        "bg-indigo-600",
        "bg-amber-600",
        "bg-sky-600",
        "bg-violet-600",
        "bg-teal-600",
    ];
    if (!name) return "bg-neutral-700";
    const charCodeSum = name.split("").reduce((sum, char) => sum + char.charCodeAt(0), 0);
    return colors[charCodeSum % colors.length];
};

const UserAvatar: React.FC<UserAvatarProps> = ({
    avatarUrl,
    name,
    sizeClass = "w-8 h-8",
    textClass = "text-xs",
    isGuest = false,
}) => {
    const cleanName = (name || "").trim();
    const formattedUrl = formatImageUrl(avatarUrl);

    if (formattedUrl) {
        return (
            <div className={`${sizeClass} relative rounded-full overflow-hidden border border-neutral-200 bg-neutral-100 shrink-0`}>
                <Image
                    fill
                    src={formattedUrl}
                    alt={cleanName || "User avatar"}
                    unoptimized
                    className="object-cover w-full h-full"
                />
            </div>
        );
    }

    if (isGuest || !cleanName) {
        return (
            <div className={`${sizeClass} flex items-center justify-center rounded-full bg-neutral-500 text-white shrink-0`}>
                <svg className="w-[62%] h-[62%]" fill="currentColor" viewBox="0 0 24 24">
                    <path
                        fillRule="evenodd"
                        d="M7.5 6a4.5 4.5 0 1 1 9 0 4.5 4.5 0 0 1-9 0ZM3.751 20.105a8.25 8.25 0 0 1 16.498 0 .75.75 0 0 1-.437.695A18.683 18.683 0 0 1 12 22.5c-2.786 0-5.433-.608-7.812-1.7a.75.75 0 0 1-.437-.695Z"
                        clipRule="evenodd"
                    />
                </svg>
            </div>
        );
    }

    const initial = cleanName.charAt(0).toUpperCase();
    const bgClass = getAvatarColor(cleanName);

    return (
        <div className={`${sizeClass} flex items-center justify-center rounded-full ${bgClass} text-white font-semibold ${textClass} border border-white/80 shrink-0 select-none`}>
            {initial}
        </div>
    );
};

export default UserAvatar;
