'use client';

import { useCallback, useEffect, useState, useRef } from "react";
import useWebSocket from "react-use-websocket";
import CustomButton from "../forms/CustomButton";
import { ConversationType, UserType } from "@/app/inbox/page";
import { MessageType } from "@/app/inbox/[id]/page";
import UserAvatar from "../UserAvatar";

interface ConversationDetailProps {
    token: string;
    userId: string;
    conversation: ConversationType;
    messages: MessageType[];
}

interface IncomingWsMessage {
    body?: string;
    name?: string;
    sent_by_id?: string;
    sent_by_name?: string;
    sent_by_avatar_url?: string | null;
}

const ConversationDetail: React.FC<ConversationDetailProps> = ({
    userId,
    token,
    messages,
    conversation
}) => {
    const messagesDiv = useRef<HTMLDivElement>(null);
    const [newMessage, setNewMessage] = useState('');
    const myUser = conversation.users?.find((user) => user.id === userId);
    const otherUser = conversation.users?.find((user) => user.id !== userId);
    const [realtimeMessages, setRealtimeMessages] = useState<MessageType[]>([]);

    const wsHost = (process.env.NEXT_PUBLIC_API_HOST || 'http://127.0.0.1:8000').replace(/^http/, 'ws');

    const { sendJsonMessage } = useWebSocket(
        `${wsHost}/ws/${conversation.id}/?token=${token}`,
        {
            share: false,
            shouldReconnect: () => true,
            onMessage: (event) => {
                try {
                    const parsed = JSON.parse(event.data) as IncomingWsMessage;
                    if (!parsed || typeof parsed.body !== 'string') return;

                    const sentById = parsed.sent_by_id || '';
                    const isMyMessage = sentById === userId;
                    const sender: UserType = {
                        id: sentById || (isMyMessage ? userId : (otherUser?.id || '')),
                        name: parsed.sent_by_name || parsed.name || (isMyMessage ? (myUser?.name || '') : (otherUser?.name || '')),
                        avatar_url: parsed.sent_by_avatar_url ?? (isMyMessage ? (myUser?.avatar_url || '') : (otherUser?.avatar_url || ''))
                    };

                    const message: MessageType = {
                        id: '',
                        name: sender.name,
                        body: parsed.body,
                        sent_to: (isMyMessage ? otherUser : myUser) as UserType,
                        created_by: sender,
                        conversationId: conversation.id
                    };

                    setRealtimeMessages((prev) => [...prev, message]);
                } catch {
                    // Ignore malformed WebSocket payloads
                }
            },
        }
    );

    const scrollToBottom = useCallback(() => {
        if (messagesDiv.current) {
            messagesDiv.current.scrollTop = messagesDiv.current.scrollHeight;
        }
    }, []);

    useEffect(() => {
        const timer = setTimeout(() => {
            scrollToBottom();
        }, 50);
        return () => clearTimeout(timer);
    }, [messages, realtimeMessages, scrollToBottom]);

    const sendMessage = () => {
        const trimmed = newMessage.trim();
        if (!trimmed || !otherUser?.id) return;

        sendJsonMessage({
            event: 'chat_message',
            data: {
                body: trimmed,
                name: myUser?.name,
                sent_to_id: otherUser.id,
                conversation_id: conversation.id
            }
        });

        setNewMessage('');
    };

    const renderMessage = (message: MessageType, key: string) => {
        const isMyMessage = message.created_by.id === userId;
        return (
            <div
                key={key}
                className={`flex items-end space-x-2 w-[80%] ${isMyMessage ? 'ml-[20%] justify-end space-x-reverse' : ''}`}
            >
                {!isMyMessage && (
                    <UserAvatar
                        avatarUrl={message.created_by.avatar_url}
                        name={message.created_by.name}
                        sizeClass="w-8 h-8"
                        textClass="text-xs"
                    />
                )}
                <div className={`py-2.5 px-4 rounded-2xl text-gray-800 ${isMyMessage ? 'bg-blue-200 rounded-br-none' : 'bg-gray-200 rounded-bl-none'}`}>
                    <p className="font-bold text-xs text-gray-500 mb-1">{message.created_by.name}</p>
                    <p>{message.body}</p>
                </div>
            </div>
        );
    };

    return (
        <>
            <div
                ref={messagesDiv}
                className="h-[500px] overflow-y-auto pr-2 flex flex-col space-y-4"
            >
                {messages.map((message, index) => renderMessage(message, `hist_${index}`))}
                {realtimeMessages.map((message, index) => renderMessage(message, `rt_${index}`))}
            </div>

            <div className="mt-4 py-4 px-6 flex border border-gray-300 space-x-4 rounded-xl">
                <input
                    type="text"
                    placeholder="Type your message..."
                    className="w-full p-2 bg-gray-200 rounded-xl"
                    value={newMessage}
                    onChange={(e) => setNewMessage(e.target.value)}
                    onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                            e.preventDefault();
                            sendMessage();
                        }
                    }}
                />

                <CustomButton
                    label="Send"
                    onClick={sendMessage}
                    className="w-25"
                />
            </div>
        </>
    );
};

export default ConversationDetail;
