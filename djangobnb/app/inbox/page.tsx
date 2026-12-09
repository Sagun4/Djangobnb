import Link from "next/link";
import { getUserId } from "../lib/actions";
import apiService from "../services/apiService";
import Conversation from "../components/inbox/Conversation";
import AuthPrompt from "../components/AuthPrompt";

export type UserType = {
    id: string;
    name: string;
    avatar_url: string | null;
};

export type LastMessageType = {
    id: string;
    body: string;
    created_at: string;
    created_by_id: string;
    created_by_name: string;
};

export type ConversationType = {
    id: string;
    users: UserType[];
    modified_at?: string;
    last_message?: LastMessageType | null;
};

const InboxPage = async () => {
    const userId = await getUserId();

    if (!userId) {
        return (
            <main className="max-w-[1500px] w-full mx-auto px-4 sm:px-6 py-12">
                <AuthPrompt
                    title="Sign in to view your inbox"
                    description="Log in to chat with hosts and guests in real time."
                />
            </main>
        );
    }

    let conversations: ConversationType[] = [];
    try {
        const response = await apiService.get<ConversationType[] | { data?: ConversationType[] }>("/api/chat/");
        conversations = Array.isArray(response) ? response : response.data || [];
    } catch {
        conversations = [];
    }

    return (
        <main className="max-w-[1000px] w-full mx-auto px-4 sm:px-6 py-8 pb-16">
            <div className="pb-6 mb-6 border-b border-neutral-200">
                <h1 className="text-2xl sm:text-3xl font-bold text-neutral-900 tracking-tight">Inbox</h1>
                <p className="text-sm text-neutral-500 mt-1">
                    Your direct conversations with hosts and travelers.
                </p>
            </div>

            {conversations.length === 0 ? (
                <div className="py-20 px-6 text-center rounded-3xl border border-dashed border-neutral-300 bg-neutral-50/40">
                    <div className="w-14 h-14 mx-auto mb-4 rounded-2xl bg-white border border-neutral-200 shadow-xs flex items-center justify-center text-neutral-500">
                        <svg className="w-7 h-7" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
                            <path strokeLinecap="round" strokeLinejoin="round" d="M7.5 8.25h9m-9 3H12m-9.75 1.51c0 1.6 1.123 2.994 2.707 3.227 1.129.166 2.27.293 3.423.379.35.026.67.21.865.501L12 21l2.755-4.133a1.14 1.14 0 0 1 .865-.501 48.172 48.172 0 0 0 3.423-.379c1.584-.233 2.707-1.626 2.707-3.228V6.741c0-1.602-1.123-2.995-2.707-3.228A48.394 48.394 0 0 0 12 3c-2.392 0-4.744.175-7.043.513C3.373 3.746 2.25 5.14 2.25 6.741v6.018Z" />
                        </svg>
                    </div>
                    <h2 className="text-lg font-bold text-neutral-900">No messages yet</h2>
                    <p className="mt-1.5 text-sm text-neutral-500 max-w-md mx-auto">
                        When you message a host about a stay or receive a message from a guest, it will appear here.
                    </p>
                    <Link
                        href="/"
                        className="mt-6 inline-block px-6 py-3 rounded-xl bg-neutral-900 text-white text-sm font-semibold hover:bg-neutral-800 transition-colors"
                    >
                        Browse stays
                    </Link>
                </div>
            ) : (
                <div className="space-y-3">
                    {conversations.map((conversation) => (
                        <Conversation
                            userId={userId}
                            key={conversation.id}
                            conversation={conversation}
                        />
                    ))}
                </div>
            )}
        </main>
    );
};

export default InboxPage;
