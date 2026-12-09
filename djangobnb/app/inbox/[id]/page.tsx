import Link from "next/link";
import { getAccessToken, getUserId } from "../../lib/actions";
import apiService from "@/app/services/apiService";
import ConversationDetail from "@/app/components/inbox/ConversationDetail";
import AuthPrompt from "@/app/components/AuthPrompt";
import { ConversationType, UserType } from "../page";

export type MessageType = {
    id: string;
    name?: string;
    body: string;
    conversationId?: string;
    sent_to: UserType;
    created_by: UserType;
    created_at?: string;
};

interface ConversationDetailResponse {
    conversation?: ConversationType;
    messages?: MessageType[];
}

const ConversationPage = async ({ params }: { params: Promise<{ id: string }> }) => {
    const [resolvedParams, userId, token] = await Promise.all([
        params,
        getUserId(),
        getAccessToken(),
    ]);

    if (!userId || !token) {
        return (
            <main className="max-w-[1500px] w-full mx-auto px-4 sm:px-6 py-12">
                <AuthPrompt
                    title="Sign in to view this conversation"
                    description="Log in to read messages and chat live."
                />
            </main>
        );
    }

    let conversationData: ConversationDetailResponse | null = null;
    try {
        conversationData = await apiService.get<ConversationDetailResponse>(
            `/api/chat/${resolvedParams.id}/`
        );
    } catch {
        conversationData = null;
    }

    if (!conversationData?.conversation) {
        return (
            <main className="max-w-[1000px] w-full mx-auto px-4 sm:px-6 py-20 text-center">
                <h1 className="text-2xl font-bold text-neutral-900">Conversation not found</h1>
                <p className="text-sm text-neutral-500 mt-2">
                    This conversation doesn&apos;t exist or you don&apos;t have access to it.
                </p>
                <Link
                    href="/inbox/"
                    className="mt-6 inline-block px-6 py-3 rounded-xl bg-neutral-900 text-white text-sm font-semibold"
                >
                    Back to Inbox
                </Link>
            </main>
        );
    }

    return (
        <main className="max-w-[1000px] w-full mx-auto px-4 sm:px-6 py-6 pb-12">
            <ConversationDetail
                token={token}
                userId={userId}
                messages={conversationData.messages || []}
                conversation={conversationData.conversation}
            />
        </main>
    );
};

export default ConversationPage;
