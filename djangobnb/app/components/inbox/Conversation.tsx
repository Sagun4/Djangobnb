'use client';

import { useRouter } from "next/navigation";
import { formatDistanceToNow } from "date-fns";
import { ConversationType } from "@/app/inbox/page";
import UserAvatar from "../UserAvatar";

interface ConversationProps {
    conversation: ConversationType;
    userId: string;
}

const Conversation: React.FC<ConversationProps> = ({ conversation, userId }) => {
    const router = useRouter();
    const otherUser = conversation.users.find((user) => user.id !== userId) || conversation.users[0];
    const lastMessage = conversation.last_message;
    const timestampSource = lastMessage?.created_at || conversation.modified_at;

    let relativeTime = "";
    if (timestampSource) {
        try {
            relativeTime = formatDistanceToNow(new Date(timestampSource), { addSuffix: true });
        } catch {
            relativeTime = "";
        }
    }

    const previewPrefix =
        lastMessage && lastMessage.created_by_id === userId ? "You: " : "";

    return (
        <button
            type="button"
            onClick={() => router.push(`/inbox/${conversation.id}/`)}
            className="w-full text-left p-4 sm:p-5 cursor-pointer border border-neutral-200 bg-white rounded-2xl flex items-center gap-4 hover:shadow-md hover:border-neutral-300 transition-all group"
        >
            <UserAvatar
                avatarUrl={otherUser?.avatar_url}
                name={otherUser?.name}
                sizeClass="w-13 h-13"
                textClass="text-base"
            />
            <div className="flex-1 min-w-0">
                <div className="flex items-baseline justify-between gap-3">
                    <p className="font-bold text-base text-neutral-900 truncate group-hover:text-airbnb transition-colors">
                        {otherUser?.name || "Airnest Member"}
                    </p>
                    {relativeTime && (
                        <span className="text-xs text-neutral-400 shrink-0">{relativeTime}</span>
                    )}
                </div>
                <p className="text-sm text-neutral-500 truncate mt-1">
                    {lastMessage
                        ? `${previewPrefix}${lastMessage.body}`
                        : "Start the conversation..."}
                </p>
            </div>
            <svg
                className="w-5 h-5 text-neutral-300 group-hover:text-neutral-600 transition-colors shrink-0"
                fill="none"
                viewBox="0 0 24 24"
                strokeWidth={2}
                stroke="currentColor"
            >
                <path strokeLinecap="round" strokeLinejoin="round" d="m8.25 4.5 7.5 7.5-7.5 7.5" />
            </svg>
        </button>
    );
};

export default Conversation;
