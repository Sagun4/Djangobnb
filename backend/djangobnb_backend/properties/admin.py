from django.contrib import admin
from .models import Property, Reservation


@admin.register(Property)
class PropertyAdmin(admin.ModelAdmin):
    list_display = ('title', 'landlord', 'country', 'category', 'price_per_night', 'guests', 'created_at')
    list_filter = ('category', 'country')
    search_fields = ('title', 'description', 'country', 'landlord__email', 'landlord__name')
    ordering = ('-created_at',)


@admin.register(Reservation)
class ReservationAdmin(admin.ModelAdmin):
    list_display = ('property', 'guest', 'start_date', 'end_date', 'number_of_nights', 'total_price', 'created_at')
    list_filter = ('start_date', 'end_date')
    search_fields = ('property__title', 'guest__email', 'guest__name')
    ordering = ('-created_at',)
