from rest_framework import serializers

from useraccount.serializers import UserDetailSerializer, format_display_name
from .models import Conversation, ConversationMessage


class ConversationListSerializer(serializers.ModelSerializer):
    users = UserDetailSerializer(many=True, read_only=True)
    last_message = serializers.SerializerMethodField()

    class Meta:
        model = Conversation
        fields = ('id', 'users', 'modified_at', 'last_message')

    def get_last_message(self, obj):
        messages = getattr(obj, 'prefetched_messages', None)
        if messages is not None:
            last = messages[0] if messages else None
        else:
            last = obj.messages.select_related('created_by').order_by('-created_at').first()

        if not last:
            return None

        return {
            'id': str(last.id),
            'body': last.body,
            'created_at': last.created_at.isoformat(),
            'created_by_id': str(last.created_by_id),
            'created_by_name': format_display_name(last.created_by),
        }


class ConversationDetailSerializer(serializers.ModelSerializer):
    users = UserDetailSerializer(many=True, read_only=True)

    class Meta:
        model = Conversation
        fields = ('id', 'users', 'modified_at')


class ConversationMessageSerializer(serializers.ModelSerializer):
    sent_to = UserDetailSerializer(many=False, read_only=True)
    created_by = UserDetailSerializer(many=False, read_only=True)

    class Meta:
        model = ConversationMessage
        fields = ('id', 'body', 'sent_to', 'created_by', 'created_at')
