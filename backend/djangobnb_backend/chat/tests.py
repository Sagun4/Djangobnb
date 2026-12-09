from channels.testing import WebsocketCommunicator
from django.test import TestCase, TransactionTestCase
from rest_framework.test import APIClient
from rest_framework_simplejwt.tokens import AccessToken

from djangobnb_backend.asgi import application
from useraccount.models import User
from .models import Conversation, ConversationMessage


class ChatAPITests(TestCase):
    def setUp(self):
        self.client = APIClient()
        self.alice = User.objects.create_user(
            email='alice@example.com', name='Alice', password='StrongPassword123!'
        )
        self.bob = User.objects.create_user(
            email='bob@example.com', name='Bob', password='StrongPassword123!'
        )
        self.eve = User.objects.create_user(
            email='eve@example.com', name='Eve', password='StrongPassword123!'
        )

    def auth_headers(self, user):
        return {'HTTP_AUTHORIZATION': f'Bearer {AccessToken.for_user(user)}'}

    def test_cannot_start_conversation_with_self(self):
        res = self.client.get(
            f'/api/chat/start/{self.alice.id}/',
            **self.auth_headers(self.alice),
        )
        self.assertEqual(res.status_code, 400)

    def test_start_list_and_authorization(self):
        res = self.client.get(
            f'/api/chat/start/{self.bob.id}/',
            **self.auth_headers(self.alice),
        )
        self.assertEqual(res.status_code, 201)
        conv_id = res.json()['conversation_id']

        # Re-starting returns existing conversation
        res2 = self.client.get(
            f'/api/chat/start/{self.bob.id}/',
            **self.auth_headers(self.alice),
        )
        self.assertEqual(res2.status_code, 200)
        self.assertEqual(res2.json()['conversation_id'], conv_id)

        conv = Conversation.objects.get(id=conv_id)
        ConversationMessage.objects.create(
            conversation=conv,
            body='Hello Bob, is your cabin available?',
            sent_to=self.bob,
            created_by=self.alice,
        )

        # List includes last_message preview
        list_res = self.client.get('/api/chat/', **self.auth_headers(self.bob))
        self.assertEqual(list_res.status_code, 200)
        convs = list_res.json()
        self.assertEqual(len(convs), 1)
        self.assertEqual(convs[0]['last_message']['body'], 'Hello Bob, is your cabin available?')

        # Detail includes created_at on messages
        detail_res = self.client.get(f'/api/chat/{conv_id}/', **self.auth_headers(self.bob))
        self.assertEqual(detail_res.status_code, 200)
        self.assertIn('created_at', detail_res.json()['messages'][0])

        # Non-participant Eve gets 404
        eve_res = self.client.get(f'/api/chat/{conv_id}/', **self.auth_headers(self.eve))
        self.assertEqual(eve_res.status_code, 404)


class ChatWebsocketSecurityTests(TransactionTestCase):
    async def test_non_participant_cannot_connect_and_participant_can_send(self):
        alice = await User.objects.acreate(email='ws_alice@example.com', username='ws_alice@example.com', name='Alice')
        bob = await User.objects.acreate(email='ws_bob@example.com', username='ws_bob@example.com', name='Bob')
        eve = await User.objects.acreate(email='ws_eve@example.com', username='ws_eve@example.com', name='Eve')

        conv = await Conversation.objects.acreate()
        await conv.users.aadd(alice, bob)

        eve_token = str(AccessToken.for_user(eve))
        eve_comm = WebsocketCommunicator(application, f'/ws/{conv.id}/?token={eve_token}')
        connected, _ = await eve_comm.connect()
        self.assertFalse(connected)

        alice_token = str(AccessToken.for_user(alice))
        alice_comm = WebsocketCommunicator(application, f'/ws/{conv.id}/?token={alice_token}')
        connected, _ = await alice_comm.connect()
        self.assertTrue(connected)

        await alice_comm.send_json_to({
            'event': 'chat_message',
            'data': {
                'body': 'Hello over WS!',
                'sent_to_id': str(eve.id),  # Attempted spoof should be ignored
                'conversation_id': str(conv.id),
            },
        })
        response = await alice_comm.receive_json_from()
        self.assertEqual(response['body'], 'Hello over WS!')
        self.assertEqual(response['sent_by_id'], str(alice.id))
        self.assertTrue(response['id'])
        self.assertTrue(response['created_at'])

        saved_msg = await ConversationMessage.objects.select_related('sent_to').afirst()
        self.assertEqual(saved_msg.sent_to_id, bob.id)

        await alice_comm.disconnect()

