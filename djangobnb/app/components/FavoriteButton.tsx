'use client';

import { useState } from "react";
import apiService from "../services/apiService";
import useLoginModal from "../hooks/useLoginModal";
import useToast from "../hooks/useToast";

interface FavoriteButtonProps {
    id: string;
    is_favorite: boolean;
    markFavorite: (is_favorite: boolean) => void;
    userId?: string | null;
    variant?: "overlay" | "inline";
}

interface ToggleFavouriteResponse {
    success?: boolean;
    favourited?: boolean;
    detail?: string;
}

const FavoriteButton: React.FC<FavoriteButtonProps> = ({
    id,
    is_favorite,
    markFavorite,
    userId,
    variant = "overlay",
}) => {
    const loginModal = useLoginModal();
    const toast = useToast();
    const [pending, setPending] = useState(false);

    const toggleFavorite = async (e: React.MouseEvent<HTMLButtonElement>) => {
        e.stopPropagation();
        e.preventDefault();

        if (pending) return;

        if (userId === null) {
            loginModal.onOpen();
            return;
        }

        setPending(true);
        try {
            const response = await apiService.post<ToggleFavouriteResponse>(
                `/api/properties/${id}/toggle_favourite/`,
                JSON.stringify({})
            );

            if (typeof response.favourited === "boolean") {
                markFavorite(response.favourited);
                toast.addToast({
                    variant: "success",
                    title: response.favourited ? "Saved to favorites" : "Removed from favorites",
                }, 2500);
            } else {
                // Unauthenticated or token missing
                loginModal.onOpen();
            }
        } catch {
            toast.addToast({
                variant: "error",
                title: "Could not update favorites",
                body: "Please try again.",
            });
        } finally {
            setPending(false);
        }
    };

    if (variant === "inline") {
        return (
            <button
                type="button"
                onClick={toggleFavorite}
                disabled={pending}
                aria-label={is_favorite ? "Remove from favorites" : "Save to favorites"}
                className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl text-sm font-semibold text-neutral-800 hover:bg-neutral-100 transition-colors cursor-pointer disabled:opacity-60"
            >
                <svg
                    xmlns="http://www.w3.org/2000/svg"
                    viewBox="0 0 24 24"
                    fill={is_favorite ? "#ff385c" : "none"}
                    strokeWidth={1.8}
                    stroke={is_favorite ? "#ff385c" : "currentColor"}
                    className="w-5 h-5 transition-transform active:scale-90"
                >
                    <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        d="M21 8.25c0-2.485-2.099-4.5-4.688-4.5-1.935 0-3.597 1.126-4.312 2.733-.715-1.607-2.377-2.733-4.313-2.733C5.1 3.75 3 5.765 3 8.25c0 7.22 9 12 9 12s9-4.78 9-12Z"
                    />
                </svg>
                <span className="underline underline-offset-2">{is_favorite ? "Saved" : "Save"}</span>
            </button>
        );
    }

    return (
        <button
            type="button"
            onClick={toggleFavorite}
            disabled={pending}
            aria-label={is_favorite ? "Remove from favorites" : "Save to favorites"}
            className="absolute top-3 right-3 z-10 p-1.5 rounded-full transition-transform duration-150 hover:scale-110 active:scale-90 cursor-pointer"
        >
            <svg
                xmlns="http://www.w3.org/2000/svg"
                viewBox="0 0 24 24"
                fill={is_favorite ? "#ff385c" : "rgba(0, 0, 0, 0.45)"}
                strokeWidth={1.8}
                stroke="#ffffff"
                className="w-6 h-6 drop-shadow-sm"
            >
                <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    d="M21 8.25c0-2.485-2.099-4.5-4.688-4.5-1.935 0-3.597 1.126-4.312 2.733-.715-1.607-2.377-2.733-4.313-2.733C5.1 3.75 3 5.765 3 8.25c0 7.22 9 12 9 12s9-4.78 9-12Z"
                />
            </svg>
        </button>
    );
};

export default FavoriteButton;
