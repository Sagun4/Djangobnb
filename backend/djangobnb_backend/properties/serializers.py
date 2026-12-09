from django.utils import timezone
from rest_framework import serializers

from useraccount.serializers import UserDetailSerializer
from .models import Property, Reservation


def user_is_admin(user):
    return bool(user and getattr(user, 'is_authenticated', False) and (user.is_staff or user.is_superuser))


def user_can_manage_property(user, property_obj):
    if not user or not getattr(user, 'is_authenticated', False):
        return False
    return property_obj.landlord_id == user.id or user.is_staff or user.is_superuser


class PropertySerializer(serializers.ModelSerializer):
    is_booked = serializers.SerializerMethodField()
    upcoming_bookings_count = serializers.SerializerMethodField()
    landlord_id = serializers.UUIDField(read_only=True)
    landlord_name = serializers.SerializerMethodField()
    can_manage = serializers.SerializerMethodField()

    class Meta:
        model = Property
        fields = [
            'id',
            'title',
            'price_per_night',
            'image_url',
            'is_booked',
            'upcoming_bookings_count',
            'country',
            'country_code',
            'category',
            'bedrooms',
            'bathrooms',
            'guests',
            'landlord_id',
            'landlord_name',
            'can_manage',
            'created_at',
        ]

    def get_is_booked(self, obj):
        if hasattr(obj, 'is_booked_annotated'):
            return obj.is_booked_annotated
        today = timezone.localdate()
        return obj.reservations.filter(end_date__gte=today).exists()

    def get_upcoming_bookings_count(self, obj):
        if hasattr(obj, 'upcoming_bookings_count_annotated'):
            return obj.upcoming_bookings_count_annotated
        today = timezone.localdate()
        return obj.reservations.filter(end_date__gte=today).count()

    def get_landlord_name(self, obj):
        if obj.landlord:
            return UserDetailSerializer(obj.landlord).data.get('name')
        return None

    def get_can_manage(self, obj):
        return user_can_manage_property(self.context.get('user'), obj)


class PropertiesDetailSerializer(serializers.ModelSerializer):
    landlord = UserDetailSerializer(read_only=True, many=False)
    is_favorite = serializers.SerializerMethodField()
    upcoming_bookings_count = serializers.SerializerMethodField()
    can_manage = serializers.SerializerMethodField()

    class Meta:
        model = Property
        fields = [
            'id',
            'title',
            'description',
            'price_per_night',
            'image_url',
            'bedrooms',
            'bathrooms',
            'guests',
            'country',
            'country_code',
            'category',
            'landlord',
            'is_favorite',
            'upcoming_bookings_count',
            'can_manage',
            'created_at',
        ]

    def get_is_favorite(self, obj):
        user = self.context.get('user')
        if not user or not user.is_authenticated:
            return False
        return obj.favourited.filter(pk=user.pk).exists()

    def get_upcoming_bookings_count(self, obj):
        if hasattr(obj, 'upcoming_bookings_count_annotated'):
            return obj.upcoming_bookings_count_annotated
        today = timezone.localdate()
        return obj.reservations.filter(end_date__gte=today).count()

    def get_can_manage(self, obj):
        return user_can_manage_property(self.context.get('user'), obj)


class ReservationListSerializer(serializers.ModelSerializer):
    property = PropertySerializer(read_only=True, many=False)
    guest = UserDetailSerializer(read_only=True, many=False)
    landlord = serializers.SerializerMethodField()

    class Meta:
        model = Reservation
        fields = [
            'id',
            'property',
            'guest',
            'landlord',
            'start_date',
            'end_date',
            'number_of_nights',
            'guests',
            'total_price',
            'created_at',
        ]

    def get_landlord(self, obj):
        if obj.property and obj.property.landlord:
            return UserDetailSerializer(obj.property.landlord).data
        return None
