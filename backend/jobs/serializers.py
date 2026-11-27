from django.utils import timezone
from rest_framework import serializers

from .models import Category, Job


class CategorySerializer(serializers.ModelSerializer):
    class Meta:
        model = Category
        fields = ["id", "name"]


class JobSerializer(serializers.ModelSerializer):
    provider_name = serializers.CharField(source="provider.username", read_only=True)
    category_name = serializers.CharField(source="category.name", read_only=True)

    class Meta:
        model = Job
        fields = [
            "id", "provider", "provider_name", "category", "category_name",
            "title", "description", "pay_amount", "date", "start_time", "end_time",
            "address_text", "latitude", "longitude", "workers_needed",
            "status", "created_at",
        ]
        read_only_fields = ["id", "provider", "status", "created_at"]

    def validate_date(self, value):
        if value < timezone.localdate():
            raise serializers.ValidationError("The job date cannot be in the past.")
        return value

    def validate_pay_amount(self, value):
        if value <= 0:
            raise serializers.ValidationError("Pay must be more than 0.")
        return value

    def validate_workers_needed(self, value):
        if value < 1:
            raise serializers.ValidationError("At least 1 worker is needed.")
        return value

    def validate_latitude(self, value):
        if not -90 <= value <= 90:
            raise serializers.ValidationError("Latitude must be between -90 and 90.")
        return value

    def validate_longitude(self, value):
        if not -180 <= value <= 180:
            raise serializers.ValidationError("Longitude must be between -180 and 180.")
        return value

    def validate(self, data):
        start = data.get("start_time", getattr(self.instance, "start_time", None))
        end = data.get("end_time", getattr(self.instance, "end_time", None))
        if start and end and end <= start:
            raise serializers.ValidationError("End time must be after start time.")
        return data