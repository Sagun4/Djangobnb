'use client';

import { useState } from "react";
import { useRouter } from "next/navigation";
import useLoginModal from "../hooks/useLoginModal";
import useToast from "../hooks/useToast";
import apiService from "../services/apiService";

interface ContactButtonProps {
    userId: string | null;
    landlordId: string;
    label?: string;
    variant?: "primary" | "outline";
    className?: string;
}

interface StartConversationResponse {
    success?: boolean;
    conversation_id?: string;
    error?: string;
}

const ContactButton: React.FC<ContactButtonProps> = ({
    userId,
    landlordId,
    label = "Message host",
    variant = "primary",
    className = "",
}) => {
    const loginModal = useLoginModal();
    const toast = useToast();
    const router = useRouter();
    const [loading, setLoading] = useState(false);

    const startConversation = async () => {
        if (loading) return;
        if (!userId) {
            loginModal.onOpen();
            return;
        }

        setLoading(true);
        try {
            const conversation = await apiService.get<StartConversationResponse>(
                `/api/chat/start/${landlordId}/`
            );

            if (conversation.conversation_id) {
                router.push(`/inbox/${conversation.conversation_id}/`);
            } else {
                toast.addToast({
                    variant: "error",
                    title: "Could not start conversation",
                    body: conversation.error || "Please try again.",
                });
            }
        } catch {
            toast.addToast({
                variant: "error",
                title: "Connection error",
                body: "Unable to message host right now.",
            });
        } finally {
            setLoading(false);
        }
    };

    const styleClass =
        variant === "outline"
            ? "border border-neutral-300 bg-white hover:bg-neutral-50 text-neutral-900"
            : "bg-gradient-to-r from-[#ff385c] to-[#e61e4d] hover:from-[#e61e4d] hover:to-[#d70466] text-white shadow-sm";

    return (
        <button
            type="button"
            disabled={loading}
            onClick={startConversation}
            className={`inline-flex items-center justify-center gap-2 py-3 px-5 cursor-pointer text-sm font-semibold rounded-xl transition-all disabled:opacity-60 ${styleClass} ${className}`}
        >
            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" strokeWidth={1.8} stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" d="M7.5 8.25h9m-9 3H12m-9.75 1.51c0 1.6 1.123 2.994 2.707 3.227 1.129.166 2.27.293 3.423.379.35.026.67.21.865.501L12 21l2.755-4.133a1.14 1.14 0 0 1 .865-.501 48.172 48.172 0 0 0 3.423-.379c1.584-.233 2.707-1.626 2.707-3.228V6.741c0-1.602-1.123-2.995-2.707-3.228A48.394 48.394 0 0 0 12 3c-2.392 0-4.744.175-7.043.513C3.373 3.746 2.25 5.14 2.25 6.741v6.018Z" />
            </svg>
            {loading ? "Opening chat..." : label}
        </button>
    );
};

export default ContactButton;
