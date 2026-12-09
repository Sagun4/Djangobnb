from django.test import TestCase
from rest_framework.test import APIClient
from rest_framework_simplejwt.tokens import AccessToken

from useraccount.models import User


class UserAccountAPITests(TestCase):
    def setUp(self):
        self.client = APIClient()
        self.user = User.objects.create_user(
            email='user@example.com', name='Jane Doe', password='StrongPassword123!'
        )

    def auth_headers(self, user):
        return {'HTTP_AUTHORIZATION': f'Bearer {AccessToken.for_user(user)}'}

    def test_me_get_and_update_validation(self):
        res = self.client.get('/api/auth/me/', **self.auth_headers(self.user))
        self.assertEqual(res.status_code, 200)
        self.assertEqual(res.json()['email'], 'user@example.com')
        self.assertEqual(res.json()['name'], 'Jane Doe')

        # Blank name rejected
        res = self.client.post(
            '/api/auth/me/',
            {'name': '   '},
            **self.auth_headers(self.user),
        )
        self.assertEqual(res.status_code, 400)

        # Valid name update
        res = self.client.post(
            '/api/auth/me/',
            {'name': 'Jane Smith'},
            **self.auth_headers(self.user),
        )
        self.assertEqual(res.status_code, 200)
        self.assertEqual(res.json()['name'], 'Jane Smith')
