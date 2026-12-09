from dj_rest_auth.registration.serializers import RegisterSerializer
from rest_framework import serializers
from .models import User


def format_display_name(user):
    name = (getattr(user, 'name', '') or '').strip()
    if not name or '@' in name:
        email = getattr(user, 'email', '') or name or ''
        prefix = email.split('@')[0]
        clean_name = prefix.replace('.', ' ').replace('_', ' ').replace('-', ' ').strip()
        return clean_name.title() if clean_name else 'Guest'
    return name


class CustomRegisterSerializer(RegisterSerializer):
    username = serializers.CharField(required=False, allow_blank=True)
    name = serializers.CharField(required=False, allow_blank=True)

    def validate_email(self, email):
        email = super().validate_email(email)
        if User.objects.filter(email__iexact=email).exists() or User.objects.filter(username__iexact=email).exists():
            raise serializers.ValidationError("A user is already registered with this e-mail address.")
        return email

    def get_cleaned_data(self):
        data = super().get_cleaned_data()
        email = self.validated_data.get("email", "")
        username = self.validated_data.get("username") or email
        name = (self.validated_data.get("name") or "").strip() or username or email
        data["username"] = username
        data["name"] = name
        return data

    def save(self, request):
        user = super().save(request)
        email = self.validated_data.get("email", "")
        if not user.username:
            user.username = self.validated_data.get("username") or email
        cleaned_name = (self.validated_data.get("name") or "").strip()
        if cleaned_name:
            user.name = cleaned_name
        elif not user.name:
            user.name = user.username or email
        user.save()
        return user


class UserDetailSerializer(serializers.ModelSerializer):
    name = serializers.SerializerMethodField()

    class Meta:
        model = User
        fields = [
            'id',
            'name',
            'avatar_url',
        ]

    def get_name(self, obj):
        return format_display_name(obj)


class UserMeSerializer(UserDetailSerializer):
    is_admin = serializers.SerializerMethodField()

    class Meta(UserDetailSerializer.Meta):
        fields = [
            'id',
            'name',
            'email',
            'avatar_url',
            'is_staff',
            'is_superuser',
            'is_admin',
            'date_joined',
        ]

    def get_is_admin(self, obj):
        return bool(obj.is_staff or obj.is_superuser)
