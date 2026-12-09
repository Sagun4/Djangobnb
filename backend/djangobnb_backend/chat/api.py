from django.db.models import Prefetch
from django.http import JsonResponse
from rest_framework.decorators import api_view

from useraccount.models import User

from .models import Conversation, ConversationMessage
from .serializers import (
    ConversationDetailSerializer,
    ConversationListSerializer,
    ConversationMessageSerializer,
)


@api_view(['GET'])
def conversations_list(request):
    latest_messages = Prefetch(
        'messages',
        queryset=ConversationMessage.objects.select_related('created_by').order_by('-created_at'),
        to_attr='prefetched_messages',
    )
    conversations = (
        request.user.conversations
        .prefetch_related('users', latest_messages)
        .order_by('-modified_at')
    )
    serializer = ConversationListSerializer(conversations, many=True)

    return JsonResponse(serializer.data, safe=False)


@api_view(['GET'])
def conversations_detail(request, pk):
    try:
        conversation = request.user.conversations.prefetch_related('users').get(pk=pk)
    except Conversation.DoesNotExist:
        return JsonResponse({'error': 'Conversation not found'}, status=404)

    conversation_serializer = ConversationDetailSerializer(conversation, many=False)
    messages = conversation.messages.select_related('sent_to', 'created_by').order_by('created_at')
    messages_serializer = ConversationMessageSerializer(messages, many=True)

    return JsonResponse({
        'conversation': conversation_serializer.data,
        'messages': messages_serializer.data,
    }, safe=False)


@api_view(['GET', 'POST'])
def conversations_start(request, user_id):
    if str(user_id) == str(request.user.id):
        return JsonResponse({'success': False, 'error': 'You cannot start a conversation with yourself.'}, status=400)

    conversations = (
        Conversation.objects.filter(users=request.user)
        .filter(users__id=user_id)
        .distinct()
    )

    if conversations.exists():
        conversation = conversations.first()
        return JsonResponse({'success': True, 'conversation_id': str(conversation.id)})

    try:
        user = User.objects.get(pk=user_id)
    except User.DoesNotExist:
        return JsonResponse({'error': 'User not found'}, status=404)

    conversation = Conversation.objects.create()
    conversation.users.add(request.user, user)

    return JsonResponse({'success': True, 'conversation_id': str(conversation.id)}, status=201)
