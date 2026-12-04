import re

from django.contrib.auth.password_validation import validate_password
from django.utils import timezone
from rest_framework import serializers

from .models import User


def clean_phone(value):
    cleaned = "".join(ch for ch in value if ch not in " -()")
    if cleaned and not re.fullmatch(r"\+?\d{10,14}", cleaned):
        raise serializers.ValidationError(
            "Enter a valid phone number, for example 9876543210."
        )
    return cleaned


class RegisterSerializer(serializers.ModelSerializer):
    password = serializers.CharField(write_only=True, validators=[validate_password])
    accept_terms = serializers.BooleanField(write_only=True)

    class Meta:
        model = User
        fields = [
            "id", "username", "email", "password", "accept_terms",
            "role", "phone", "area", "bio", "latitude", "longitude",
        ]
        extra_kwargs = {"email": {"required": True}}

    def validate_phone(self, value):
        return clean_phone(value)

    def validate_accept_terms(self, value):
        if value is not True:
            raise serializers.ValidationError(
                "You must be 18 or older and accept the Terms and Privacy Policy."
            )
        return value

    def create(self, validated_data):
        validated_data.pop("accept_terms")
        password = validated_data.pop("password")
        user = User(**validated_data)
        user.set_password(password)
        user.terms_accepted_at = timezone.now()
        user.save()
        return user


class UserSerializer(serializers.ModelSerializer):
    class Meta:
        model = User
        fields = [
            "id", "username", "email", "role", "phone", "area", "bio",
            "latitude", "longitude", "is_verified",
            "verification_note", "verification_requested_at",
        ]
        read_only_fields = [
            "id", "username", "role", "is_verified",
            "verification_note", "verification_requested_at",
        ]

    def validate_phone(self, value):
        return clean_phone(value)

    def validate(self, data):
        instance = self.instance
        lat = data.get("latitude", instance.latitude if instance else None)
        lng = data.get("longitude", instance.longitude if instance else None)

        if (lat is None) != (lng is None):
            raise serializers.ValidationError("Set both latitude and longitude, or neither.")
        if lat is not None and not -90 <= lat <= 90:
            raise serializers.ValidationError({"latitude": "Latitude must be between -90 and 90."})
        if lng is not None and not -180 <= lng <= 180:
            raise serializers.ValidationError({"longitude": "Longitude must be between -180 and 180."})
        return data


class ChangePasswordSerializer(serializers.Serializer):
    old_password = serializers.CharField(write_only=True)
    new_password = serializers.CharField(write_only=True)

    def validate_old_password(self, value):
        if not self.context["request"].user.check_password(value):
            raise serializers.ValidationError("Your current password is not correct.")
        return value

    def validate_new_password(self, value):
        validate_password(value, self.context["request"].user)
        return value

    def validate(self, data):
        if data["old_password"] == data["new_password"]:
            raise serializers.ValidationError(
                {"new_password": "Choose a password that is different from the current one."}
            )
        return data


class VerificationRequestSerializer(serializers.Serializer):
    note = serializers.CharField(min_length=10, max_length=300)