from django.db.models import Avg
from django.utils import timezone
from rest_framework import serializers

from .models import Application, Category, Job, Report, Review


class CategorySerializer(serializers.ModelSerializer):
    class Meta:
        model = Category
        fields = ["id", "name"]


class JobSerializer(serializers.ModelSerializer):
    provider_name = serializers.CharField(source="provider.username", read_only=True)
    category_name = serializers.CharField(source="category.name", read_only=True)
    distance_km = serializers.SerializerMethodField()

    class Meta:
        model = Job
        fields = [
            "id", "provider", "provider_name", "category", "category_name",
            "title", "description", "pay_amount", "date", "start_time", "end_time",
            "address_text", "latitude", "longitude", "workers_needed",
            "status", "distance_km", "created_at",
        ]
        read_only_fields = ["id", "provider", "status", "created_at"]

    def get_distance_km(self, obj):
        return getattr(obj, "distance_km", None)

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


class ApplicationSerializer(serializers.ModelSerializer):
    job_detail = JobSerializer(source="job", read_only=True)
    worker_name = serializers.CharField(source="worker.username", read_only=True)
    worker_bio = serializers.CharField(source="worker.bio", read_only=True)
    worker_area = serializers.CharField(source="worker.area", read_only=True)
    worker_verified = serializers.BooleanField(source="worker.is_verified", read_only=True)
    worker_rating = serializers.SerializerMethodField()

    class Meta:
        model = Application
        fields = [
            "id", "job", "job_detail", "worker", "worker_name", "worker_bio",
            "worker_area", "worker_verified", "worker_rating", "message",
            "status", "is_paid", "applied_at",
        ]
        read_only_fields = ["id", "job", "worker", "status", "is_paid", "applied_at"]

    def get_worker_rating(self, obj):
        average = obj.worker.reviews_received.aggregate(avg=Avg("rating"))["avg"]
        return round(average, 1) if average is not None else None


class ReviewSerializer(serializers.ModelSerializer):
    reviewer_name = serializers.CharField(source="reviewer.username", read_only=True)
    reviewee_name = serializers.CharField(source="reviewee.username", read_only=True)

    class Meta:
        model = Review
        fields = [
            "id", "job", "reviewer", "reviewer_name", "reviewee",
            "reviewee_name", "rating", "comment", "created_at",
        ]
        read_only_fields = [
            "id", "job", "reviewer", "reviewer_name", "reviewee",
            "reviewee_name", "created_at",
        ]

class ReportSerializer(serializers.ModelSerializer):
    reported_user_name = serializers.CharField(source="reported_user.username", read_only=True)

    class Meta:
        model = Report
        fields = [
            "id", "job", "reporter", "reported_user", "reported_user_name",
            "reason", "details", "status", "created_at",
        ]
        read_only_fields = [
            "id", "reporter", "reported_user_name", "status", "created_at",
        ]
        extra_kwargs = {
            "job": {"required": True, "allow_null": False},
            "reason": {"min_length": 3},
        }