import json
import logging

from asgiref.sync import sync_to_async
from channels.generic.websocket import AsyncWebsocketConsumer
from django.utils import timezone

from useraccount.serializers import format_display_name
from .models import Conversation, ConversationMessage

logger = logging.getLogger(__name__)


class ChatConsumer(AsyncWebsocketConsumer):
    async def connect(self):
        self.room_name = self.scope['url_route']['kwargs']['room_name']
        self.room_group_name = f'chat_{self.room_name}'

        user = self.scope['user']
        if not user.is_authenticated:
            await self.close(code=4001)
            return

        is_participant = await self.is_conversation_participant(self.room_name, user.id)
        if not is_participant:
            await self.close(code=4003)
            return

        await self.channel_layer.group_add(
            self.room_group_name,
            self.channel_name
        )
        await self.accept()

    async def disconnect(self, close_code):
        if hasattr(self, 'room_group_name'):
            await self.channel_layer.group_discard(
                self.room_group_name,
                self.channel_name
            )

    async def receive(self, text_data):
        try:
            user = self.scope['user']
            if not user.is_authenticated:
                return

            data = json.loads(text_data)
            payload = data.get('data', {})

            body = (payload.get('body') or '').strip()
            if not body or len(body) > 5000:
                return

            saved = await self.save_message(self.room_name, body, user)
            if not saved:
                return

            message_id, created_at, sent_to_id = saved
            sent_by_id = str(user.id)
            sent_by_name = format_display_name(user)
            sent_by_avatar_url = user.avatar_url() if hasattr(user, 'avatar_url') else None

            await self.channel_layer.group_send(
                self.room_group_name,
                {
                    'type': 'chat_message',
                    'id': message_id,
                    'body': body,
                    'name': sent_by_name,
                    'sent_by_id': sent_by_id,
                    'sent_by_name': sent_by_name,
                    'sent_by_avatar_url': sent_by_avatar_url,
                    'created_at': created_at,
                }
            )

            if sent_to_id:
                await self.channel_layer.group_send(
                    f'user_{sent_to_id}',
                    {
                        'type': 'chat_notification',
                        'conversation_id': str(self.room_name),
                        'body': body,
                        'name': sent_by_name,
                        'sent_by_id': sent_by_id,
                    }
                )
        except Exception as exc:
            logger.exception("ChatConsumer error in receive: %s", exc)

    async def chat_message(self, event):
        await self.send(text_data=json.dumps({
            'id': event.get('id', ''),
            'body': event['body'],
            'name': event['name'],
            'sent_by_id': event.get('sent_by_id', ''),
            'sent_by_name': event.get('sent_by_name', event['name']),
            'sent_by_avatar_url': event.get('sent_by_avatar_url', None),
            'created_at': event.get('created_at', ''),
        }))

    @sync_to_async
    def is_conversation_participant(self, room_name, user_id):
        try:
            return Conversation.objects.filter(id=room_name, users__id=user_id).exists()
        except Exception:
            return False

    @sync_to_async
    def save_message(self, conversation_id, body, user):
        try:
            conversation = Conversation.objects.prefetch_related('users').get(
                id=conversation_id,
                users__id=user.id,
            )
        except Conversation.DoesNotExist:
            return None

        other_user = conversation.users.exclude(id=user.id).first()
        if not other_user:
            return None

        message = ConversationMessage.objects.create(
            conversation=conversation,
            body=body,
            sent_to=other_user,
            created_by=user,
        )
        Conversation.objects.filter(id=conversation.id).update(modified_at=timezone.now())
        return str(message.id), message.created_at.isoformat(), str(other_user.id)


class NotificationConsumer(AsyncWebsocketConsumer):
    async def connect(self):
        user = self.scope['user']
        if user.is_authenticated:
            self.group_name = f'user_{user.id}'
            await self.channel_layer.group_add(
                self.group_name,
                self.channel_name
            )
            await self.accept()
        else:
            await self.close(code=4001)

    async def disconnect(self, close_code):
        if hasattr(self, 'group_name'):
            await self.channel_layer.group_discard(
                self.group_name,
                self.channel_name
            )

    async def chat_notification(self, event):
        await self.send(text_data=json.dumps(event))

    async def booking_notification(self, event):
        await self.send(text_data=json.dumps(event))
