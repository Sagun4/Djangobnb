from decimal import Decimal
from django import forms
from django.forms import ModelForm

from .models import Property

VALID_CATEGORIES = {
    'beach',
    'cabins',
    'tiny-homes',
    'lake',
    'camping',
    'city',
    'countryside',
    'skiing',
    'tropical',
    'desert',
    'castles',
}


class PropertyForm(ModelForm):
    class Meta:
        model = Property
        fields = (
            'title',
            'description',
            'price_per_night',
            'bedrooms',
            'bathrooms',
            'guests',
            'country',
            'country_code',
            'category',
            'images',
        )

    def clean_title(self):
        title = (self.cleaned_data.get('title') or '').strip()
        if len(title) < 3:
            raise forms.ValidationError('Title must be at least 3 characters long.')
        return title

    def clean_description(self):
        description = (self.cleaned_data.get('description') or '').strip()
        if len(description) < 10:
            raise forms.ValidationError('Description must be at least 10 characters long.')
        return description

    def clean_price_per_night(self):
        price = self.cleaned_data.get('price_per_night')
        if price is None or price <= Decimal('0'):
            raise forms.ValidationError('Price per night must be greater than 0.')
        if price > Decimal('100000'):
            raise forms.ValidationError('Price per night cannot exceed $100,000.')
        return price

    def clean_bedrooms(self):
        bedrooms = self.cleaned_data.get('bedrooms')
        if bedrooms is None or bedrooms < 0 or bedrooms > 50:
            raise forms.ValidationError('Bedrooms must be between 0 and 50.')
        return bedrooms

    def clean_bathrooms(self):
        bathrooms = self.cleaned_data.get('bathrooms')
        if bathrooms is None or bathrooms < 1 or bathrooms > 50:
            raise forms.ValidationError('Bathrooms must be between 1 and 50.')
        return bathrooms

    def clean_guests(self):
        guests = self.cleaned_data.get('guests')
        if guests is None or guests < 1 or guests > 100:
            raise forms.ValidationError('Maximum guests must be between 1 and 100.')
        return guests

    def clean_country(self):
        country = (self.cleaned_data.get('country') or '').strip()
        if not country:
            raise forms.ValidationError('Country is required.')
        return country

    def clean_country_code(self):
        country_code = (self.cleaned_data.get('country_code') or '').strip().upper()
        if not country_code:
            raise forms.ValidationError('Country code is required.')
        return country_code

    def clean_category(self):
        category = (self.cleaned_data.get('category') or '').strip().lower()
        if not category:
            raise forms.ValidationError('Category is required.')
        return category

    def clean_images(self):
        image = self.cleaned_data.get('images')
        if image and hasattr(image, 'size') and image.size > 10 * 1024 * 1024:
            raise forms.ValidationError('Image file size cannot exceed 10 MB.')
        return image
