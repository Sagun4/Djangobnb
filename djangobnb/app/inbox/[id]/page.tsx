import { getAccessToken, getUserId } from "../../lib/actions";
import apiService from "@/app/services/apiService";
import ConversationDetail from "@/app/components/inbox/ConversationDetail";
import { ConversationType, UserType } from "../page";

export type MessageType = {
    id: string;
    name: string;
    body: string;
    conversationId: string;
    sent_to: UserType;
    created_by: UserType;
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
            <main className="max-w-[1500px] mx-auto px-6 py-12">
                <p>You need to be authenticated...</p>
            </main>
        );
    }

    let conversationData: ConversationDetailResponse;
    try {
        conversationData = await apiService.get<ConversationDetailResponse>(`/api/chat/${resolvedParams.id}/`);
    } catch {
        return (
            <main className="max-w-[1500px] mx-auto px-6 py-12">
                <p>Error: Conversation not found or API error.</p>
            </main>
        );
    }

    if (!conversationData.conversation) {
        return (
            <main className="max-w-[1500px] mx-auto px-6 py-12">
                <p>Conversation not found.</p>
            </main>
        );
    }

    return (
        <main className="max-w-[1500px] mx-auto px-6 pb-6">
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
