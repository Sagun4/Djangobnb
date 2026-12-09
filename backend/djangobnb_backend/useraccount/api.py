import io
import logging

from django.conf import settings
from django.core.files.base import ContentFile
from django.http import JsonResponse
from django.utils import timezone
from google.auth.transport import requests as google_requests
from google.oauth2 import id_token as google_id_token
from PIL import Image
import requests as http_requests
from rest_framework.decorators import api_view, authentication_classes, permission_classes
from rest_framework_simplejwt.tokens import RefreshToken

from properties.serializers import ReservationListSerializer

from .models import User
from .serializers import UserDetailSerializer, UserMeSerializer, format_display_name

logger = logging.getLogger(__name__)

VALID_GOOGLE_ISSUERS = ('accounts.google.com', 'https://accounts.google.com')


def _attach_google_avatar(user, picture_url):
    if not picture_url or not str(picture_url).startswith('https://'):
        return
    try:
        resp = http_requests.get(picture_url, timeout=5)
        if resp.status_code != 200 or not resp.content or len(resp.content) > 5 * 1024 * 1024:
            return
        img = Image.open(io.BytesIO(resp.content))
        img.verify()
        ext = (img.format or 'JPEG').lower()
        if ext == 'jpeg':
            ext = 'jpg'
        user.avatar.save(f'google_{user.id}.{ext}', ContentFile(resp.content), save=True)
    except Exception as exc:
        logger.debug('Skipping Google avatar download for user %s: %s', user.id, exc)


@api_view(['GET', 'POST'])
@authentication_classes([])
@permission_classes([])
def google_auth(request):
    client_id = getattr(settings, 'GOOGLE_CLIENT_ID', '').strip()

    if request.method == 'GET':
        return JsonResponse({
            'client_id': client_id,
            'configured': bool(client_id),
        })

    if not client_id:
        return JsonResponse(
            {'error': 'Google Sign-In is not configured on the server.'},
            status=503,
        )

    credential = (request.data.get('credential') or '').strip()
    if not credential:
        return JsonResponse({'error': 'Google credential token is required.'}, status=400)

    try:
        idinfo = google_id_token.verify_oauth2_token(
            credential,
            google_requests.Request(),
            client_id,
        )
    except ValueError as exc:
        logger.warning('Invalid Google ID token: %s', exc)
        return JsonResponse({'error': 'Invalid or expired Google sign-in token.'}, status=401)
    except Exception as exc:
        logger.exception('Google token verification error: %s', exc)
        return JsonResponse({'error': 'Unable to verify Google account. Please try again.'}, status=502)

    if idinfo.get('iss') not in VALID_GOOGLE_ISSUERS:
        return JsonResponse({'error': 'Invalid token issuer.'}, status=401)

    if not idinfo.get('email_verified'):
        return JsonResponse({'error': 'Google account email must be verified.'}, status=400)

    email = (idinfo.get('email') or '').strip().lower()
    if not email:
        return JsonResponse({'error': 'Google account did not provide an email address.'}, status=400)

    google_name = (idinfo.get('name') or '').strip()
    picture_url = idinfo.get('picture')

    user = User.objects.filter(email__iexact=email).first()
    created = False

    if user:
        if not user.is_active:
            return JsonResponse({'error': 'This account is inactive.'}, status=403)
        fields_to_update = ['last_login']
        user.last_login = timezone.now()
        if (not user.name or '@' in user.name) and google_name:
            user.name = google_name
            fields_to_update.append('name')
        user.save(update_fields=fields_to_update)
    else:
        display_name = google_name or email.split('@')[0]
        user = User(
            email=email,
            username=email,
            name=display_name,
            is_active=True,
        )
        user.set_unusable_password()
        user.save()
        created = True
        if picture_url:
            _attach_google_avatar(user, picture_url)

    refresh = RefreshToken.for_user(user)
    return JsonResponse(
        {
            'access': str(refresh.access_token),
            'refresh': str(refresh),
            'user': {
                'pk': str(user.id),
                'id': str(user.id),
                'email': user.email,
                'name': format_display_name(user),
                'avatar_url': user.avatar_url(),
            },
            'created': created,
        },
        status=201 if created else 200,
    )


@api_view(['GET'])
@authentication_classes([])
@permission_classes([])
def landlord_detail(request, pk):
    try:
        user = User.objects.get(pk=pk)
    except User.DoesNotExist:
        return JsonResponse({'error': 'User not found'}, status=404)

    serializer = UserDetailSerializer(user, many=False)
    return JsonResponse(serializer.data, safe=False)


@api_view(['GET'])
def reservations_list(request):
    reservations = (
        request.user.reservations
        .select_related('property', 'property__landlord', 'guest')
        .order_by('-created_at')
    )
    serializer = ReservationListSerializer(reservations, many=True)
    return JsonResponse(serializer.data, safe=False)


@api_view(['GET', 'POST'])
def me(request):
    user = request.user
    if request.method == 'POST':
        raw_name = request.data.get('name')
        avatar = request.FILES.get('avatar')

        if raw_name is not None:
            cleaned_name = str(raw_name).strip()
            if not cleaned_name:
                return JsonResponse({'error': 'Display name cannot be empty.'}, status=400)
            if len(cleaned_name) > 255:
                return JsonResponse({'error': 'Display name cannot exceed 255 characters.'}, status=400)
            user.name = cleaned_name

        if avatar:
            if avatar.size > 10 * 1024 * 1024:
                return JsonResponse({'error': 'Avatar image cannot exceed 10 MB.'}, status=400)
            try:
                img = Image.open(avatar)
                img.verify()
                avatar.seek(0)
            except Exception:
                return JsonResponse({'error': 'Uploaded file is not a valid image.'}, status=400)

            old_avatar = user.avatar if user.avatar else None
            user.avatar = avatar
            user.save()
            if old_avatar:
                try:
                    old_avatar.delete(save=False)
                except Exception as exc:
                    logger.warning('Could not delete old avatar for user %s: %s', user.id, exc)
        else:
            user.save()

    serializer = UserMeSerializer(user, many=False)
    return JsonResponse(serializer.data, safe=False)
