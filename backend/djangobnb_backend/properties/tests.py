from datetime import timedelta
from decimal import Decimal
import io
import shutil
import tempfile

from django.core.files.uploadedfile import SimpleUploadedFile
from django.test import TestCase, override_settings
from django.utils import timezone
from PIL import Image
from rest_framework.test import APIClient
from rest_framework_simplejwt.tokens import AccessToken

from useraccount.models import User
from .models import Property, Reservation


TEST_MEDIA_ROOT = tempfile.mkdtemp(prefix='djangobnb_test_media_')


def make_test_image(name='test.png', color=(255, 56, 92)):
    buf = io.BytesIO()
    img = Image.new('RGB', (100, 100), color=color)
    img.save(buf, format='PNG')
    return SimpleUploadedFile(name, buf.getvalue(), content_type='image/png')


@override_settings(MEDIA_ROOT=TEST_MEDIA_ROOT)
class PropertyAPITests(TestCase):
    @classmethod
    def tearDownClass(cls):
        super().tearDownClass()
        shutil.rmtree(TEST_MEDIA_ROOT, ignore_errors=True)
    def setUp(self):
        self.client = APIClient()
        self.host = User.objects.create_user(
            email='host@example.com',
            name='Host Alice',
            password='StrongPassword123!',
        )
        self.guest = User.objects.create_user(
            email='guest@example.com',
            name='Guest Bob',
            password='StrongPassword123!',
        )
        self.other = User.objects.create_user(
            email='other@example.com',
            name='Other Carol',
            password='StrongPassword123!',
        )
        self.property = Property.objects.create(
            landlord=self.host,
            title='Cozy Beachfront Villa',
            description='A gorgeous beachfront villa with ocean views and private pool.',
            bedrooms=2,
            bathrooms=2,
            guests=4,
            price_per_night=Decimal('200.00'),
            country='Spain',
            country_code='ES',
            category='beach',
            images=make_test_image('villa.png'),
        )

    def auth_headers(self, user):
        token = str(AccessToken.for_user(user))
        return {'HTTP_AUTHORIZATION': f'Bearer {token}'}

    def test_property_list_filters_and_invalid_params(self):
        # Basic list
        res = self.client.get('/api/properties/')
        self.assertEqual(res.status_code, 200)
        data = res.json()['data']
        self.assertEqual(len(data), 1)
        self.assertEqual(data[0]['country'], 'Spain')
        self.assertEqual(data[0]['category'], 'beach')

        # Unauthenticated favorites=true returns empty list (not all properties!)
        res = self.client.get('/api/properties/?favorites=true')
        self.assertEqual(res.status_code, 200)
        self.assertEqual(res.json()['data'], [])

        # Invalid numeric / UUID query params do not crash (no 500)
        res = self.client.get('/api/properties/?numGuests=NaN&numBedrooms=abc&landlord_id=not-a-uuid')
        self.assertEqual(res.status_code, 200)
        self.assertEqual(res.json()['data'], [])

        # Case-insensitive country & category filter
        res = self.client.get('/api/properties/?country=spain&category=BEACH&numGuests=4')
        self.assertEqual(res.status_code, 200)
        self.assertEqual(len(res.json()['data']), 1)

        # Too many guests filters it out
        res = self.client.get('/api/properties/?numGuests=5')
        self.assertEqual(res.status_code, 200)
        self.assertEqual(len(res.json()['data']), 0)

    def test_create_property_validation_and_success(self):
        # Invalid negative price -> 400
        res = self.client.post(
            '/api/properties/create/',
            {
                'title': 'Bad Price Cabin',
                'description': 'A nice cabin in the mountains.',
                'price_per_night': '-50',
                'bedrooms': '1',
                'bathrooms': '1',
                'guests': '2',
                'country': 'Norway',
                'country_code': 'NO',
                'category': 'cabins',
            },
            **self.auth_headers(self.host),
        )
        self.assertEqual(res.status_code, 400)
        self.assertFalse(res.json()['success'])

        # Valid create -> 201
        res = self.client.post(
            '/api/properties/create/',
            {
                'title': 'Nordic Pine Cabin',
                'description': 'Peaceful cedar cabin surrounded by snow-covered pines.',
                'price_per_night': '150.00',
                'bedrooms': '2',
                'bathrooms': '1',
                'guests': '4',
                'country': 'Norway',
                'country_code': 'NO',
                'category': 'cabins',
                'images': make_test_image('cabin.png'),
            },
            format='multipart',
            **self.auth_headers(self.host),
        )
        self.assertEqual(res.status_code, 201)
        self.assertTrue(res.json()['success'])
        self.assertEqual(Property.objects.count(), 2)

    def test_update_property_owner_only_and_preserves_image(self):
        # Non-owner forbidden
        res = self.client.post(
            f'/api/properties/{self.property.id}/update/',
            {'title': 'Hacked Title'},
            **self.auth_headers(self.guest),
        )
        self.assertEqual(res.status_code, 403)

        # Owner update without uploading a new image preserves existing image
        original_image_name = self.property.images.name
        res = self.client.post(
            f'/api/properties/{self.property.id}/update/',
            {'title': 'Updated Beach Villa', 'price_per_night': '250.00'},
            **self.auth_headers(self.host),
        )
        self.assertEqual(res.status_code, 200)
        self.assertTrue(res.json()['success'])
        self.property.refresh_from_db()
        self.assertEqual(self.property.title, 'Updated Beach Villa')
        self.assertEqual(self.property.price_per_night, Decimal('250.00'))
        self.assertEqual(self.property.images.name, original_image_name)

    def test_delete_property_authorization_and_removal(self):
        # Unauthenticated -> 401
        res = self.client.delete(f'/api/properties/{self.property.id}/delete/')
        self.assertEqual(res.status_code, 401)

        # Non-owner -> 403
        res = self.client.delete(
            f'/api/properties/{self.property.id}/delete/',
            **self.auth_headers(self.guest),
        )
        self.assertEqual(res.status_code, 403)
        self.assertTrue(Property.objects.filter(id=self.property.id).exists())

        # Owner deletes via DELETE -> 200 & gone from DB
        res = self.client.delete(
            f'/api/properties/{self.property.id}/delete/',
            **self.auth_headers(self.host),
        )
        self.assertEqual(res.status_code, 200)
        self.assertTrue(res.json()['success'])
        self.assertFalse(Property.objects.filter(id=self.property.id).exists())

        # Subsequent GET -> 404
        res = self.client.get(f'/api/properties/{self.property.id}/')
        self.assertEqual(res.status_code, 404)

    def test_restful_delete_on_detail_endpoint(self):
        res = self.client.delete(
            f'/api/properties/{self.property.id}/',
            **self.auth_headers(self.host),
        )
        self.assertEqual(res.status_code, 200)
        self.assertFalse(Property.objects.filter(id=self.property.id).exists())

    def test_booking_validation_server_pricing_overlap_and_cancel(self):
        today = timezone.localdate()
        start1 = today + timedelta(days=2)
        end1 = today + timedelta(days=5)  # 3 nights

        # Self-booking rejected
        res = self.client.post(
            f'/api/properties/{self.property.id}/book/',
            {'start_date': start1.isoformat(), 'end_date': end1.isoformat(), 'guests': 2},
            **self.auth_headers(self.host),
        )
        self.assertEqual(res.status_code, 400)

        # Past date rejected
        res = self.client.post(
            f'/api/properties/{self.property.id}/book/',
            {
                'start_date': (today - timedelta(days=2)).isoformat(),
                'end_date': (today + timedelta(days=1)).isoformat(),
                'guests': 2,
            },
            **self.auth_headers(self.guest),
        )
        self.assertEqual(res.status_code, 400)

        # Guests exceeding capacity rejected
        res = self.client.post(
            f'/api/properties/{self.property.id}/book/',
            {'start_date': start1.isoformat(), 'end_date': end1.isoformat(), 'guests': 9},
            **self.auth_headers(self.guest),
        )
        self.assertEqual(res.status_code, 400)

        # Tampered client total_price & nights are ignored; server calculates 200 * 3 * 1.05 = 630.00
        res = self.client.post(
            f'/api/properties/{self.property.id}/book/',
            {
                'start_date': start1.isoformat(),
                'end_date': end1.isoformat(),
                'guests': 2,
                'number_of_nights': 1,
                'total_price': '0.01',
            },
            **self.auth_headers(self.guest),
        )
        self.assertEqual(res.status_code, 201)
        booking = Reservation.objects.get(property=self.property, guest=self.guest)
        self.assertEqual(booking.number_of_nights, 3)
        self.assertEqual(booking.total_price, Decimal('630.00'))

        # Overlapping booking -> 409 Conflict
        res = self.client.post(
            f'/api/properties/{self.property.id}/book/',
            {
                'start_date': (start1 + timedelta(days=1)).isoformat(),
                'end_date': (end1 + timedelta(days=1)).isoformat(),
                'guests': 1,
            },
            **self.auth_headers(self.other),
        )
        self.assertEqual(res.status_code, 409)

        # Back-to-back check-in on previous check-out day -> ALLOWED!
        res = self.client.post(
            f'/api/properties/{self.property.id}/book/',
            {
                'start_date': end1.isoformat(),
                'end_date': (end1 + timedelta(days=2)).isoformat(),
                'guests': 1,
            },
            **self.auth_headers(self.other),
        )
        self.assertEqual(res.status_code, 201)

        # Host reservations endpoint returns both bookings
        res = self.client.get('/api/properties/host-reservations/', **self.auth_headers(self.host))
        self.assertEqual(res.status_code, 200)
        self.assertEqual(len(res.json()['data']), 2)

        # Third-party cannot cancel guest's booking -> 403
        res = self.client.delete(
            f'/api/properties/reservations/{booking.id}/cancel/',
            **self.auth_headers(self.other),
        )
        self.assertEqual(res.status_code, 403)

        # Guest cancels own booking -> 200
        res = self.client.delete(
            f'/api/properties/reservations/{booking.id}/cancel/',
            **self.auth_headers(self.guest),
        )
        self.assertEqual(res.status_code, 200)
        self.assertFalse(Reservation.objects.filter(id=booking.id).exists())

    def test_favorites_toggle_and_list(self):
        res = self.client.post(
            f'/api/properties/{self.property.id}/toggle_favourite/',
            **self.auth_headers(self.guest),
        )
        self.assertEqual(res.status_code, 200)
        self.assertTrue(res.json()['favourited'])

        res = self.client.get('/api/properties/?favorites=true', **self.auth_headers(self.guest))
        self.assertEqual(res.status_code, 200)
        self.assertEqual(len(res.json()['data']), 1)

        # Detail endpoint includes is_favorite=True for guest
        res = self.client.get(f'/api/properties/{self.property.id}/', **self.auth_headers(self.guest))
        self.assertTrue(res.json()['data']['is_favorite'])

    def test_admin_can_edit_and_delete_any_property(self):
        admin_user = User.objects.create_superuser(
            email='admin@example.com',
            name='Super Admin',
            password='StrongPassword123!',
        )
        staff_user = User.objects.create_user(
            email='staff@example.com',
            name='Staff Mod',
            password='StrongPassword123!',
        )
        staff_user.is_staff = True
        staff_user.save()

        # List and detail expose is_admin=True & can_manage=True for admin/staff, False for regular guest
        guest_list = self.client.get('/api/properties/', **self.auth_headers(self.guest)).json()
        self.assertFalse(guest_list['is_admin'])
        self.assertFalse(guest_list['data'][0]['can_manage'])

        admin_list = self.client.get('/api/properties/', **self.auth_headers(admin_user)).json()
        self.assertTrue(admin_list['is_admin'])
        self.assertTrue(admin_list['data'][0]['can_manage'])

        admin_detail = self.client.get(
            f'/api/properties/{self.property.id}/',
            **self.auth_headers(admin_user),
        ).json()
        self.assertTrue(admin_detail['is_admin'])
        self.assertTrue(admin_detail['data']['can_manage'])

        # Staff/admin can edit another landlord's property while preserving original landlord
        res = self.client.post(
            f'/api/properties/{self.property.id}/update/',
            {'title': 'Admin Moderated Villa', 'price_per_night': '210.00'},
            **self.auth_headers(staff_user),
        )
        self.assertEqual(res.status_code, 200)
        self.assertTrue(res.json()['success'])
        self.property.refresh_from_db()
        self.assertEqual(self.property.title, 'Admin Moderated Villa')
        self.assertEqual(self.property.landlord_id, self.host.id)

        # Admin can also edit via PATCH on detail endpoint
        res = self.client.patch(
            f'/api/properties/{self.property.id}/',
            {'title': 'Superuser Edited Villa'},
            format='json',
            **self.auth_headers(admin_user),
        )
        self.assertEqual(res.status_code, 200)
        self.property.refresh_from_db()
        self.assertEqual(self.property.title, 'Superuser Edited Villa')
        self.assertEqual(self.property.landlord_id, self.host.id)

        # Admin can delete another landlord's property
        res = self.client.delete(
            f'/api/properties/{self.property.id}/delete/',
            **self.auth_headers(admin_user),
        )
        self.assertEqual(res.status_code, 200)
        self.assertTrue(res.json()['success'])
        self.assertFalse(Property.objects.filter(id=self.property.id).exists())

