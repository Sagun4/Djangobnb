from django.http import JsonResponse
from rest_framework.decorators import api_view, authentication_classes, permission_classes

from properties.serializers import ReservationListSerializer

from .models import User
from .serializers import UserDetailSerializer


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
    reservations = request.user.reservations.select_related('property').all()
    serializer = ReservationListSerializer(reservations, many=True)
    return JsonResponse(serializer.data, safe=False)


@api_view(['GET', 'POST'])
def me(request):
    user = request.user
    if request.method == 'POST':
        name = request.data.get('name')
        avatar = request.FILES.get('avatar')
        if name:
            user.name = name
        if avatar:
            user.avatar = avatar
        user.save()

    serializer = UserDetailSerializer(user, many=False)
    return JsonResponse(serializer.data, safe=False)
