from unittest.mock import patch

from django.test import TestCase, override_settings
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

    @override_settings(GOOGLE_CLIENT_ID='')
    def test_google_auth_unconfigured_returns_503(self):
        cfg = self.client.get('/api/auth/google/')
        self.assertEqual(cfg.status_code, 200)
        self.assertFalse(cfg.json()['configured'])
        self.assertEqual(cfg.json()['client_id'], '')

        res = self.client.post('/api/auth/google/', {'credential': 'fake'}, format='json')
        self.assertEqual(res.status_code, 503)

    @override_settings(GOOGLE_CLIENT_ID='test-client-id.apps.googleusercontent.com')
    def test_google_auth_missing_and_invalid_token(self):
        cfg = self.client.get('/api/auth/google/')
        self.assertEqual(cfg.status_code, 200)
        self.assertTrue(cfg.json()['configured'])
        self.assertEqual(cfg.json()['client_id'], 'test-client-id.apps.googleusercontent.com')

        res = self.client.post('/api/auth/google/', {}, format='json')
        self.assertEqual(res.status_code, 400)

        with patch('useraccount.api.google_id_token.verify_oauth2_token', side_effect=ValueError('bad token')):
            res = self.client.post('/api/auth/google/', {'credential': 'invalid'}, format='json')
            self.assertEqual(res.status_code, 401)

    @override_settings(GOOGLE_CLIENT_ID='test-client-id.apps.googleusercontent.com')
    def test_google_auth_unverified_email_rejected(self):
        payload = {
            'iss': 'https://accounts.google.com',
            'email': 'unverified@example.com',
            'email_verified': False,
            'name': 'Unverified User',
        }
        with patch('useraccount.api.google_id_token.verify_oauth2_token', return_value=payload):
            res = self.client.post('/api/auth/google/', {'credential': 'valid'}, format='json')
            self.assertEqual(res.status_code, 400)

    @override_settings(GOOGLE_CLIENT_ID='test-client-id.apps.googleusercontent.com')
    def test_google_auth_signup_and_existing_login(self):
        new_payload = {
            'iss': 'https://accounts.google.com',
            'email': 'newgoogle@example.com',
            'email_verified': True,
            'name': 'Google Traveler',
        }
        with patch('useraccount.api.google_id_token.verify_oauth2_token', return_value=new_payload):
            res = self.client.post('/api/auth/google/', {'credential': 'valid-new'}, format='json')
            self.assertEqual(res.status_code, 201)
            data = res.json()
            self.assertTrue(data['created'])
            self.assertIn('access', data)
            self.assertIn('refresh', data)
            self.assertEqual(data['user']['email'], 'newgoogle@example.com')

            created_user = User.objects.get(email='newgoogle@example.com')
            self.assertEqual(created_user.name, 'Google Traveler')
            self.assertFalse(created_user.has_usable_password())

        # Existing user login preserves existing customized display name
        existing_payload = {
            'iss': 'https://accounts.google.com',
            'email': 'USER@example.com',
            'email_verified': True,
            'name': 'Different Google Name',
        }
        with patch('useraccount.api.google_id_token.verify_oauth2_token', return_value=existing_payload):
            res = self.client.post('/api/auth/google/', {'credential': 'valid-existing'}, format='json')
            self.assertEqual(res.status_code, 200)
            data = res.json()
            self.assertFalse(data['created'])
            self.assertEqual(data['user']['pk'], str(self.user.id))
            self.user.refresh_from_db()
            self.assertEqual(self.user.name, 'Jane Doe')
