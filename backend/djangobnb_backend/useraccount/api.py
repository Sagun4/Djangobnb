import logging

from django.http import JsonResponse
from PIL import Image
from rest_framework.decorators import api_view, authentication_classes, permission_classes

from properties.serializers import ReservationListSerializer

from .models import User
from .serializers import UserDetailSerializer, UserMeSerializer

logger = logging.getLogger(__name__)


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
