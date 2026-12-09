'use client';

import Link from "next/link";
import { useCallback, useEffect, useState, useRef } from "react";
import useWebSocket, { ReadyState } from "react-use-websocket";
import { format } from "date-fns";
import { ConversationType, UserType } from "@/app/inbox/page";
import { MessageType } from "@/app/inbox/[id]/page";
import UserAvatar from "../UserAvatar";
import { getWebSocketHost } from "@/app/services/apiService";

interface ConversationDetailProps {
    token: string;
    userId: string;
    conversation: ConversationType;
    messages: MessageType[];
}

interface IncomingWsMessage {
    id?: string;
    body?: string;
    name?: string;
    sent_by_id?: string;
    sent_by_name?: string;
    sent_by_avatar_url?: string | null;
    created_at?: string;
}

const ConversationDetail: React.FC<ConversationDetailProps> = ({
    userId,
    token,
    messages,
    conversation,
}) => {
    const messagesDiv = useRef<HTMLDivElement>(null);
    const [newMessage, setNewMessage] = useState("");
    const myUser = conversation.users?.find((user) => user.id === userId);
    const otherUser = conversation.users?.find((user) => user.id !== userId);
    const [realtimeMessages, setRealtimeMessages] = useState<MessageType[]>([]);

    const wsUrl = `${getWebSocketHost()}/ws/${conversation.id}/?token=${encodeURIComponent(token)}`;

    const { sendJsonMessage, readyState } = useWebSocket(wsUrl, {
        share: false,
        shouldReconnect: () => true,
        reconnectAttempts: 10,
        reconnectInterval: 3000,
        onMessage: (event) => {
            try {
                const parsed = JSON.parse(event.data) as IncomingWsMessage;
                if (!parsed || typeof parsed.body !== "string") return;

                const sentById = parsed.sent_by_id || "";
                const isMyMessage = sentById === userId;
                const sender: UserType = {
                    id: sentById || (isMyMessage ? userId : otherUser?.id || ""),
                    name:
                        parsed.sent_by_name ||
                        parsed.name ||
                        (isMyMessage ? myUser?.name || "You" : otherUser?.name || "Member"),
                    avatar_url:
                        parsed.sent_by_avatar_url ??
                        (isMyMessage ? myUser?.avatar_url || null : otherUser?.avatar_url || null),
                };

                const message: MessageType = {
                    id: parsed.id || `rt_${Date.now()}_${Math.random()}`,
                    name: sender.name,
                    body: parsed.body,
                    sent_to: (isMyMessage ? otherUser : myUser) as UserType,
                    created_by: sender,
                    conversationId: conversation.id,
                    created_at: parsed.created_at || new Date().toISOString(),
                };

                setRealtimeMessages((prev) => {
                    if (parsed.id && prev.some((m) => m.id === parsed.id)) {
                        return prev;
                    }
                    return [...prev, message];
                });
            } catch {
                // Ignore malformed WebSocket payloads
            }
        },
    });

    const isConnected = readyState === ReadyState.OPEN;

    const scrollToBottom = useCallback(() => {
        if (messagesDiv.current) {
            messagesDiv.current.scrollTop = messagesDiv.current.scrollHeight;
        }
    }, []);

    useEffect(() => {
        window.scrollTo({ top: 0, behavior: "instant" as ScrollBehavior });
    }, [conversation.id]);

    useEffect(() => {
        const timer = setTimeout(scrollToBottom, 40);
        return () => clearTimeout(timer);
    }, [messages, realtimeMessages, scrollToBottom]);

    const sendMessage = (e?: React.FormEvent) => {
        e?.preventDefault();
        const trimmed = newMessage.trim();
        if (!trimmed || !otherUser?.id || !isConnected) return;

        sendJsonMessage({
            event: "chat_message",
            data: {
                body: trimmed,
                name: myUser?.name,
                sent_to_id: otherUser.id,
                conversation_id: conversation.id,
            },
        });

        setNewMessage("");
    };

    const allMessages = [...messages, ...realtimeMessages];

    const formatTimestamp = (iso?: string) => {
        if (!iso) return "";
        try {
            return format(new Date(iso), "MMM d, h:mm a");
        } catch {
            return "";
        }
    };

    return (
        <div className="rounded-3xl border border-neutral-200 bg-white shadow-sm overflow-hidden flex flex-col h-[calc(100vh-140px)] min-h-[500px] max-h-[760px]">
            {/* Chat Header */}
            <div className="px-4 sm:px-6 py-4 border-b border-neutral-200 flex items-center justify-between gap-4 bg-white">
                <div className="flex items-center gap-3 min-w-0">
                    <Link
                        href="/inbox/"
                        aria-label="Back to inbox"
                        className="p-2 -ml-2 rounded-full hover:bg-neutral-100 text-neutral-600 transition-colors"
                    >
                        <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor">
                            <path strokeLinecap="round" strokeLinejoin="round" d="M15.75 19.5 8.25 12l7.5-7.5" />
                        </svg>
                    </Link>

                    <UserAvatar
                        avatarUrl={otherUser?.avatar_url}
                        name={otherUser?.name}
                        sizeClass="w-10 h-10"
                        textClass="text-sm"
                    />

                    <div className="min-w-0">
                        {otherUser?.id ? (
                            <Link
                                href={`/landlords/${otherUser.id}/`}
                                className="font-bold text-base text-neutral-900 hover:text-airbnb transition-colors truncate block"
                            >
                                {otherUser.name}
                            </Link>
                        ) : (
                            <p className="font-bold text-base text-neutral-900 truncate">Conversation</p>
                        )}
                        <div className="flex items-center gap-1.5 text-xs text-neutral-500">
                            <span
                                className={`w-2 h-2 rounded-full ${
                                    isConnected ? "bg-emerald-500" : "bg-amber-400 animate-pulse"
                                }`}
                            />
                            <span>{isConnected ? "Live connected" : "Connecting..."}</span>
                        </div>
                    </div>
                </div>
            </div>

            {/* Messages Area */}
            <div
                ref={messagesDiv}
                className="flex-1 overflow-y-auto px-4 sm:px-6 py-6 flex flex-col space-y-4 bg-neutral-50/50"
            >
                {allMessages.length === 0 ? (
                    <div className="my-auto text-center py-10">
                        <p className="text-sm font-semibold text-neutral-700">
                            Say hello to {otherUser?.name || "your host"}!
                        </p>
                        <p className="text-xs text-neutral-400 mt-1">
                            Ask about check-in details, local tips, or availability.
                        </p>
                    </div>
                ) : (
                    allMessages.map((message, index) => {
                        const isMyMessage = message.created_by.id === userId;
                        const timeLabel = formatTimestamp(message.created_at);

                        return (
                            <div
                                key={message.id || `msg_${index}`}
                                className={`flex items-end gap-2.5 max-w-[85%] sm:max-w-[75%] ${
                                    isMyMessage ? "ml-auto flex-row-reverse" : "mr-auto"
                                }`}
                            >
                                {!isMyMessage && (
                                    <UserAvatar
                                        avatarUrl={message.created_by.avatar_url}
                                        name={message.created_by.name}
                                        sizeClass="w-8 h-8"
                                        textClass="text-xs"
                                    />
                                )}
                                <div className={`flex flex-col ${isMyMessage ? "items-end" : "items-start"}`}>
                                    <div
                                        className={`py-2.5 px-4 rounded-2xl text-sm leading-relaxed break-words shadow-2xs ${
                                            isMyMessage
                                                ? "bg-neutral-900 text-white rounded-br-sm"
                                                : "bg-white border border-neutral-200 text-neutral-800 rounded-bl-sm"
                                        }`}
                                    >
                                        <p className="whitespace-pre-wrap">{message.body}</p>
                                    </div>
                                    {timeLabel && (
                                        <span className="text-[11px] text-neutral-400 mt-1 px-1">
                                            {timeLabel}
                                        </span>
                                    )}
                                </div>
                            </div>
                        );
                    })
                )}
            </div>

            {/* Composer */}
            <form
                onSubmit={sendMessage}
                className="p-3 sm:p-4 border-t border-neutral-200 bg-white flex items-center gap-3"
            >
                <input
                    type="text"
                    placeholder={isConnected ? "Write a message..." : "Connecting to chat..."}
                    className="flex-1 px-4 py-3 bg-neutral-100 border border-transparent focus:border-neutral-300 focus:bg-white rounded-full text-sm focus:outline-none transition-all"
                    value={newMessage}
                    onChange={(e) => setNewMessage(e.target.value)}
                    maxLength={5000}
                />

                <button
                    type="submit"
                    disabled={!newMessage.trim() || !isConnected}
                    className="px-5 py-3 rounded-full bg-gradient-to-r from-[#ff385c] to-[#e61e4d] hover:from-[#e61e4d] hover:to-[#d70466] text-white text-sm font-semibold transition-all cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed shrink-0 inline-flex items-center gap-1.5"
                >
                    <span>Send</span>
                    <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" d="M6 12 3.269 3.125A59.769 59.769 0 0 1 21.485 12 59.768 59.768 0 0 1 3.27 20.875L5.999 12Zm0 0h7.5" />
                    </svg>
                </button>
            </form>
        </div>
    );
};

export default ConversationDetail;
