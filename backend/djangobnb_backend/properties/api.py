import logging

from asgiref.sync import async_to_sync
from channels.layers import get_channel_layer
from django.db.models import Exists, OuterRef
from django.http import JsonResponse
from rest_framework.decorators import api_view, authentication_classes, permission_classes
from rest_framework_simplejwt.tokens import AccessToken

from useraccount.models import User

from .forms import PropertyForm
from .models import Property, Reservation
from .serializers import (
    PropertiesDetailSerializer,
    PropertySerializer,
    ReservationListSerializer,
)

logger = logging.getLogger(__name__)


@api_view(['GET'])
@authentication_classes([])
@permission_classes([])
def property_list(request):
    user = None
    auth_header = request.META.get('HTTP_AUTHORIZATION', '')
    if auth_header.startswith('Bearer '):
        raw_token = auth_header.split('Bearer ', 1)[1].strip()
        if raw_token and raw_token not in ('null', 'undefined'):
            try:
                token = AccessToken(raw_token)
                user = User.objects.get(id=token.payload['user_id'])
            except Exception:
                user = None

    favourites = []
    properties = Property.objects.all().annotate(
        is_booked_annotated=Exists(Reservation.objects.filter(property=OuterRef('pk')))
    )

    favorites = request.GET.get('favorites', '')
    landlord_id = request.GET.get('landlord_id')
    country = request.GET.get('country', '')
    category = request.GET.get('category', '')
    checkin_date = request.GET.get('checkIn') or request.GET.get('checkin', '')
    checkout_date = request.GET.get('checkOut') or request.GET.get('checkout', '')
    bedrooms = request.GET.get('numBedrooms', '')
    guests = request.GET.get('numGuests', '')
    bathrooms = request.GET.get('numBathrooms', '')

    if checkin_date and checkout_date:
        conflicting_properties = Reservation.objects.filter(
            start_date__lte=checkout_date,
            end_date__gte=checkin_date
        ).values_list('property_id', flat=True)
        properties = properties.exclude(id__in=conflicting_properties)

    if landlord_id:
        properties = properties.filter(landlord__id=landlord_id)

    if favorites and user:
        properties = properties.filter(favourited=user)

    if guests:
        properties = properties.filter(guests__gte=guests)

    if bedrooms:
        properties = properties.filter(bedrooms__gte=bedrooms)

    if bathrooms:
        properties = properties.filter(bathrooms__gte=bathrooms)

    if country:
        properties = properties.filter(country=country)

    if category and category != 'undefined':
        properties = properties.filter(category=category)

    if user:
        favourites = list(user.favourited_properties.values_list('id', flat=True))

    serializer = PropertySerializer(properties, many=True)

    return JsonResponse({
        'data': serializer.data,
        'favourites': favourites
    })


@api_view(['GET'])
@authentication_classes([])
@permission_classes([])
def property_detail(request, property_id):
    try:
        property_obj = Property.objects.select_related('landlord').get(id=property_id)
        serializer = PropertiesDetailSerializer(property_obj)
        return JsonResponse({'data': serializer.data})
    except Property.DoesNotExist:
        return JsonResponse({'error': 'Property not found'}, status=404)


@api_view(['GET'])
@authentication_classes([])
@permission_classes([])
def property_reservations(request, property_id):
    try:
        property_obj = Property.objects.get(id=property_id)
        reservations = Reservation.objects.filter(property=property_obj).select_related('property')
        serializer = ReservationListSerializer(reservations, many=True)
        return JsonResponse({'data': serializer.data}, safe=False)
    except Property.DoesNotExist:
        return JsonResponse({'error': 'Property not found'}, status=404)


@api_view(['POST'])
def create_property(request):
    form = PropertyForm(request.POST, request.FILES)
    if form.is_valid():
        property_obj = form.save(commit=False)
        property_obj.landlord = request.user
        property_obj.save()
        serializer = PropertySerializer(property_obj)
        return JsonResponse({'success': True, 'data': serializer.data})
    return JsonResponse({'success': False, 'errors': form.errors})


@api_view(['POST'])
def book_property(request, pk):
    try:
        start_date = request.data.get('start_date')
        end_date = request.data.get('end_date')
        number_of_nights = request.data.get('number_of_nights')
        guests = request.data.get('guests')
        total_price = request.data.get('total_price')

        property_obj = Property.objects.select_related('landlord').get(pk=pk)

        conflicting_reservations = Reservation.objects.filter(
            property=property_obj,
            start_date__lte=end_date,
            end_date__gte=start_date
        )

        if conflicting_reservations.exists():
            return JsonResponse({
                'success': False,
                'error': 'This property is already booked for the selected dates.'
            })

        Reservation.objects.create(
            property=property_obj,
            guest=request.user,
            start_date=start_date,
            end_date=end_date,
            number_of_nights=number_of_nights,
            guests=guests,
            total_price=total_price,
            created_by=request.user
        )

        if property_obj.landlord:
            try:
                channel_layer = get_channel_layer()
                if channel_layer:
                    async_to_sync(channel_layer.group_send)(
                        f'user_{property_obj.landlord.id}',
                        {
                            'type': 'booking_notification',
                            'property_id': str(property_obj.id),
                            'property_title': property_obj.title,
                            'guest_name': request.user.name or request.user.email,
                        }
                    )
            except Exception as exc:
                logger.warning('Error sending booking notification to landlord: %s', exc)

        return JsonResponse({'success': True})

    except Property.DoesNotExist:
        return JsonResponse({'success': False, 'error': 'Property not found'}, status=404)
    except Exception as exc:
        logger.exception('Error booking property: %s', exc)
        return JsonResponse({'success': False, 'error': str(exc)}, status=400)


@api_view(['POST'])
def toggle_favourite(request, pk):
    try:
        property_obj = Property.objects.get(pk=pk)
        if property_obj.favourited.filter(pk=request.user.pk).exists():
            property_obj.favourited.remove(request.user)
            favourited = False
        else:
            property_obj.favourited.add(request.user)
            favourited = True

        return JsonResponse({'success': True, 'favourited': favourited})

    except Property.DoesNotExist:
        return JsonResponse({'success': False, 'error': 'Property not found'}, status=404)
    except Exception as exc:
        logger.exception('Error toggling favourite: %s', exc)
        return JsonResponse({'success': False, 'error': str(exc)}, status=400)
