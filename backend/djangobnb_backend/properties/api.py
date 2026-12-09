from datetime import datetime
from decimal import Decimal, ROUND_HALF_UP
import logging
import uuid

from asgiref.sync import async_to_sync
from channels.layers import get_channel_layer
from django.db import transaction
from django.db.models import Count, Exists, OuterRef, Q
from django.http import JsonResponse
from django.utils import timezone
from rest_framework.decorators import api_view, authentication_classes, permission_classes
from rest_framework_simplejwt.tokens import AccessToken

from useraccount.models import User
from useraccount.serializers import format_display_name

from .forms import PropertyForm
from .models import Property, Reservation
from .serializers import (
    PropertiesDetailSerializer,
    PropertySerializer,
    ReservationListSerializer,
    user_can_manage_property,
    user_is_admin,
)

logger = logging.getLogger(__name__)

SERVICE_FEE_RATE = Decimal('0.05')


def _get_optional_user(request):
    if getattr(request, 'user', None) and request.user.is_authenticated:
        return request.user

    auth_header = request.META.get('HTTP_AUTHORIZATION', '')
    if auth_header.startswith('Bearer '):
        raw_token = auth_header.split('Bearer ', 1)[1].strip()
        if raw_token and raw_token not in ('null', 'undefined'):
            try:
                token = AccessToken(raw_token)
                return User.objects.get(id=token.payload['user_id'])
            except Exception:
                return None
    return None


def _parse_int_param(raw_value):
    if raw_value in (None, '', 'undefined', 'null'):
        return None
    try:
        return int(raw_value)
    except (TypeError, ValueError):
        return None


def _parse_date(raw_value):
    if not raw_value:
        return None
    try:
        return datetime.strptime(str(raw_value).strip(), '%Y-%m-%d').date()
    except (TypeError, ValueError):
        return None


def _safe_delete_image(property_obj):
    if not property_obj.images:
        return
    try:
        property_obj.images.delete(save=False)
    except Exception as exc:
        logger.warning('Could not delete image file for property %s: %s', property_obj.id, exc)


def _send_user_notification(user_id, payload):
    try:
        channel_layer = get_channel_layer()
        if channel_layer:
            async_to_sync(channel_layer.group_send)(f'user_{user_id}', payload)
    except Exception as exc:
        logger.warning('Error sending WebSocket notification to user %s: %s', user_id, exc)


@api_view(['GET'])
@authentication_classes([])
@permission_classes([])
def property_list(request):
    user = _get_optional_user(request)
    today = timezone.localdate()

    favourites = []
    properties = (
        Property.objects.all()
        .select_related('landlord')
        .annotate(
            is_booked_annotated=Exists(
                Reservation.objects.filter(property=OuterRef('pk'), end_date__gte=today)
            ),
            upcoming_bookings_count_annotated=Count(
                'reservations',
                filter=Q(reservations__end_date__gte=today),
                distinct=True,
            ),
        )
        .order_by('-created_at')
    )

    favorites = request.GET.get('favorites', '')
    landlord_id = request.GET.get('landlord_id')
    country = (request.GET.get('country') or '').strip()
    category = (request.GET.get('category') or '').strip()
    search_text = (request.GET.get('search') or '').strip()
    checkin_date = _parse_date(request.GET.get('checkIn') or request.GET.get('checkin', ''))
    checkout_date = _parse_date(request.GET.get('checkOut') or request.GET.get('checkout', ''))
    bedrooms = _parse_int_param(request.GET.get('numBedrooms', ''))
    guests = _parse_int_param(request.GET.get('numGuests', ''))
    bathrooms = _parse_int_param(request.GET.get('numBathrooms', ''))

    if favorites.lower() in ('true', '1', 'yes'):
        if not user:
            return JsonResponse({'data': [], 'favourites': []})
        properties = properties.filter(favourited=user)

    if checkin_date and checkout_date and checkout_date > checkin_date:
        conflicting_properties = Reservation.objects.filter(
            start_date__lt=checkout_date,
            end_date__gt=checkin_date,
        ).values_list('property_id', flat=True)
        properties = properties.exclude(id__in=conflicting_properties)

    if landlord_id:
        try:
            parsed_landlord_id = uuid.UUID(str(landlord_id))
            properties = properties.filter(landlord__id=parsed_landlord_id)
        except ValueError:
            return JsonResponse({'data': [], 'favourites': []})

    if guests is not None and guests > 0:
        properties = properties.filter(guests__gte=guests)

    if bedrooms is not None and bedrooms > 0:
        properties = properties.filter(bedrooms__gte=bedrooms)

    if bathrooms is not None and bathrooms > 0:
        properties = properties.filter(bathrooms__gte=bathrooms)

    if country:
        properties = properties.filter(
            Q(country__iexact=country) | Q(country_code__iexact=country)
        )

    if category and category.lower() not in ('undefined', 'all'):
        properties = properties.filter(category__iexact=category)

    if search_text:
        properties = properties.filter(
            Q(title__icontains=search_text)
            | Q(country__icontains=search_text)
            | Q(description__icontains=search_text)
            | Q(category__icontains=search_text)
        )

    if user:
        favourites = [str(fid) for fid in user.favourited_properties.values_list('id', flat=True)]

    serializer = PropertySerializer(properties, many=True, context={'user': user})

    return JsonResponse({
        'data': serializer.data,
        'favourites': favourites,
        'is_admin': user_is_admin(user),
    })


@api_view(['GET', 'PATCH', 'PUT', 'DELETE'])
@authentication_classes([])
@permission_classes([])
def property_detail(request, property_id):
    user = _get_optional_user(request)
    today = timezone.localdate()

    try:
        property_obj = (
            Property.objects.select_related('landlord')
            .annotate(
                upcoming_bookings_count_annotated=Count(
                    'reservations',
                    filter=Q(reservations__end_date__gte=today),
                    distinct=True,
                )
            )
            .get(id=property_id)
        )
    except Property.DoesNotExist:
        return JsonResponse({'error': 'Property not found'}, status=404)

    if request.method == 'GET':
        serializer = PropertiesDetailSerializer(property_obj, context={'user': user})
        return JsonResponse({'data': serializer.data, 'is_admin': user_is_admin(user)})

    if not user:
        return JsonResponse({'success': False, 'error': 'Authentication credentials were not provided.'}, status=401)

    if not user_can_manage_property(user, property_obj):
        return JsonResponse({'success': False, 'error': 'You do not have permission to modify this property.'}, status=403)

    if request.method == 'DELETE':
        return _perform_property_delete(property_obj)

    return _perform_property_update(request, property_obj, user)


def _perform_property_delete(property_obj):
    deleted_id = str(property_obj.id)
    title = property_obj.title
    _safe_delete_image(property_obj)
    property_obj.delete()
    return JsonResponse({
        'success': True,
        'deleted_id': deleted_id,
        'message': f'Property "{title}" has been removed.',
    })


def _perform_property_update(request, property_obj, user):
    merged_data = {
        'title': property_obj.title,
        'description': property_obj.description,
        'price_per_night': property_obj.price_per_night,
        'bedrooms': property_obj.bedrooms,
        'bathrooms': property_obj.bathrooms,
        'guests': property_obj.guests,
        'country': property_obj.country,
        'country_code': property_obj.country_code,
        'category': property_obj.category,
    }
    incoming_data = request.POST if request.POST else request.data
    for field in merged_data:
        if field in incoming_data and incoming_data.get(field) not in (None, ''):
            merged_data[field] = incoming_data.get(field)

    old_image = property_obj.images if request.FILES.get('images') else None
    form = PropertyForm(merged_data, request.FILES, instance=property_obj)
    if form.is_valid():
        updated_property = form.save()
        if old_image and old_image != updated_property.images:
            try:
                old_image.delete(save=False)
            except Exception as exc:
                logger.warning('Could not clean up old image for property %s: %s', property_obj.id, exc)
        serializer = PropertiesDetailSerializer(updated_property, context={'user': user})
        return JsonResponse({'success': True, 'data': serializer.data})

    return JsonResponse({'success': False, 'errors': form.errors}, status=400)


@api_view(['DELETE', 'POST'])
def delete_property(request, property_id):
    try:
        property_obj = Property.objects.get(id=property_id)
    except Property.DoesNotExist:
        return JsonResponse({'success': False, 'error': 'Property not found'}, status=404)

    if not user_can_manage_property(request.user, property_obj):
        return JsonResponse({'success': False, 'error': 'You do not have permission to delete this property.'}, status=403)

    return _perform_property_delete(property_obj)


@api_view(['POST', 'PATCH', 'PUT'])
def update_property(request, property_id):
    try:
        property_obj = Property.objects.select_related('landlord').get(id=property_id)
    except Property.DoesNotExist:
        return JsonResponse({'success': False, 'error': 'Property not found'}, status=404)

    if not user_can_manage_property(request.user, property_obj):
        return JsonResponse({'success': False, 'error': 'You do not have permission to edit this property.'}, status=403)

    return _perform_property_update(request, property_obj, request.user)


@api_view(['GET'])
@authentication_classes([])
@permission_classes([])
def property_reservations(request, property_id):
    try:
        property_obj = Property.objects.get(id=property_id)
    except Property.DoesNotExist:
        return JsonResponse({'error': 'Property not found'}, status=404)

    today = timezone.localdate()
    reservations = (
        Reservation.objects.filter(property=property_obj, end_date__gte=today)
        .select_related('property', 'property__landlord', 'guest')
        .order_by('start_date')
    )
    serializer = ReservationListSerializer(reservations, many=True)
    return JsonResponse({'data': serializer.data}, safe=False)


@api_view(['GET'])
def host_reservations(request):
    scope = (request.GET.get('scope') or '').strip().lower()
    queryset = Reservation.objects.select_related('property', 'property__landlord', 'guest')
    if scope == 'all' and user_is_admin(request.user):
        reservations = queryset.order_by('-start_date', '-created_at')
    else:
        reservations = queryset.filter(property__landlord=request.user).order_by('-start_date', '-created_at')
    serializer = ReservationListSerializer(reservations, many=True)
    return JsonResponse({'data': serializer.data})


@api_view(['POST'])
def create_property(request):
    data = request.POST if request.POST else request.data
    form = PropertyForm(data, request.FILES)
    if form.is_valid():
        property_obj = form.save(commit=False)
        property_obj.landlord = request.user
        property_obj.save()
        serializer = PropertySerializer(property_obj)
        return JsonResponse({'success': True, 'data': serializer.data}, status=201)
    return JsonResponse({'success': False, 'errors': form.errors}, status=400)


@api_view(['POST'])
def book_property(request, pk):
    start_date = _parse_date(request.data.get('start_date'))
    end_date = _parse_date(request.data.get('end_date'))
    guests = _parse_int_param(request.data.get('guests'))

    if not start_date or not end_date:
        return JsonResponse(
            {'success': False, 'error': 'Please provide valid check-in and check-out dates (YYYY-MM-DD).'},
            status=400,
        )

    today = timezone.localdate()
    if start_date < today:
        return JsonResponse(
            {'success': False, 'error': 'Check-in date cannot be in the past.'},
            status=400,
        )

    if end_date <= start_date:
        return JsonResponse(
            {'success': False, 'error': 'Check-out date must be at least one night after check-in.'},
            status=400,
        )

    if guests is None or guests < 1:
        return JsonResponse(
            {'success': False, 'error': 'Number of guests must be at least 1.'},
            status=400,
        )

    try:
        with transaction.atomic():
            property_obj = (
                Property.objects.select_for_update()
                .select_related('landlord')
                .get(pk=pk)
            )

            if property_obj.landlord_id == request.user.id:
                return JsonResponse(
                    {'success': False, 'error': 'You cannot book your own property.'},
                    status=400,
                )

            if guests > property_obj.guests:
                return JsonResponse(
                    {
                        'success': False,
                        'error': f'This property accommodates a maximum of {property_obj.guests} guest(s).',
                    },
                    status=400,
                )

            conflicting_reservations = Reservation.objects.filter(
                property=property_obj,
                start_date__lt=end_date,
                end_date__gt=start_date,
            )

            if conflicting_reservations.exists():
                return JsonResponse(
                    {
                        'success': False,
                        'error': 'This property is already booked for the selected dates.',
                    },
                    status=409,
                )

            number_of_nights = (end_date - start_date).days
            subtotal = property_obj.price_per_night * Decimal(number_of_nights)
            service_fee = (subtotal * SERVICE_FEE_RATE).quantize(Decimal('0.01'), rounding=ROUND_HALF_UP)
            total_price = (subtotal + service_fee).quantize(Decimal('0.01'), rounding=ROUND_HALF_UP)

            reservation = Reservation.objects.create(
                property=property_obj,
                guest=request.user,
                start_date=start_date,
                end_date=end_date,
                number_of_nights=number_of_nights,
                guests=guests,
                total_price=total_price,
                created_by=request.user,
            )

        if property_obj.landlord:
            _send_user_notification(
                property_obj.landlord.id,
                {
                    'type': 'booking_notification',
                    'property_id': str(property_obj.id),
                    'property_title': property_obj.title,
                    'guest_name': format_display_name(request.user),
                },
            )

        serializer = ReservationListSerializer(reservation)
        return JsonResponse({'success': True, 'data': serializer.data}, status=201)

    except Property.DoesNotExist:
        return JsonResponse({'success': False, 'error': 'Property not found'}, status=404)
    except Exception as exc:
        logger.exception('Error booking property: %s', exc)
        return JsonResponse({'success': False, 'error': 'Unable to complete booking. Please try again.'}, status=400)


@api_view(['DELETE', 'POST'])
def cancel_reservation(request, pk):
    try:
        reservation = Reservation.objects.select_related('property', 'property__landlord', 'guest').get(pk=pk)
    except Reservation.DoesNotExist:
        return JsonResponse({'success': False, 'error': 'Reservation not found.'}, status=404)

    is_guest = reservation.guest_id == request.user.id
    is_landlord = reservation.property.landlord_id == request.user.id
    if not (is_guest or is_landlord or user_is_admin(request.user)):
        return JsonResponse({'success': False, 'error': 'You do not have permission to cancel this reservation.'}, status=403)

    if reservation.end_date < timezone.localdate():
        return JsonResponse({'success': False, 'error': 'Completed past reservations cannot be cancelled.'}, status=400)

    cancelled_id = str(reservation.id)
    property_title = reservation.property.title
    notify_user_id = reservation.property.landlord_id if is_guest else reservation.guest_id
    actor_name = format_display_name(request.user)

    reservation.delete()

    if notify_user_id:
        _send_user_notification(
            notify_user_id,
            {
                'type': 'booking_notification',
                'action': 'cancelled',
                'property_id': str(reservation.property_id),
                'property_title': property_title,
                'guest_name': actor_name,
            },
        )

    return JsonResponse({
        'success': True,
        'cancelled_id': cancelled_id,
        'message': f'Reservation for "{property_title}" has been cancelled.',
    })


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
        return JsonResponse({'success': False, 'error': 'Unable to update favorites.'}, status=400)
